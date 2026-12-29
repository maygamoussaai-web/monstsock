/**
 * src/routes/auth.tsx — MonStock auth page
 *
 *  ✓ Four en mouvement pour la signature visuelle de MonStock
 *  ✓ Mot de passe oublié + réinitialisation
 *  ✓ Essai gratuit 7 jours direct (sans code)
 *  ✓ Responsive : mobile / tablette / desktop
 */

import { createFileRoute, useRouter } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { choosePostAuthDestination, isGoogleAuthUser } from "@/lib/auth-flow";
import { toast } from "sonner";
import { Wheat, Loader2, Eye, EyeOff, CheckCircle2, ArrowLeft } from "lucide-react";
import { PaperPlaneFlight } from "@/components/baker/PaperPlaneFlight";
import { BaguetteFlourish } from "@/components/baker/BaguetteFlourish";
import { BaguetteLoader } from "@/components/Loader";

const BakerScene = lazy(() =>
  import("@/components/baker/BakerScene").then((module) => ({ default: module.BakerScene }))
);

const BAKER_GREETING = "Bonjour ! Bienvenue dans votre boulangerie.";

export const Route = createFileRoute("/auth/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Connexion et inscription — MonStock" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "description", content: "Accédez à MonStock ou créez votre espace pour piloter les finances, les stocks et la production de votre boulangerie." },
      { property: "og:title", content: "Connexion et inscription — MonStock" },
      { property: "og:description", content: "Votre espace de gestion financière et opérationnelle pour la boulangerie." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const WA_LINK =
  "https://wa.me/22360673302?text=Bonjour%2C%20je%20souhaite%20obtenir%20un%20code%20d%27inscription%20pour%20Ma%20Boulangerie";

const COUNTRY_CODES = [
  { code: "+223", label: "🇲🇱 +223 (Mali)" },
  { code: "+225", label: "🇨🇮 +225 (Côte d'Ivoire)" },
  { code: "+221", label: "🇸🇳 +221 (Sénégal)" },
  { code: "+226", label: "🇧🇫 +226 (Burkina Faso)" },
  { code: "+228", label: "🇹🇬 +228 (Togo)" },
  { code: "+229", label: "🇧🇯 +229 (Bénin)" },
  { code: "+227", label: "🇳🇪 +227 (Niger)" },
  { code: "+224", label: "🇬🇳 +224 (Guinée)" },
  { code: "+33",  label: "🇫🇷 +33 (France)" },
];

type AuthMode   = "signin" | "signup" | "forgot" | "reset";
type SignupPath = "trial" | "code";

const LOGIN_FLIGHT_MS = 1900;
const BAKER_REACTION_DELAY_MS = 440;

function firstNameOf(s?: string | null) {
  if (!s) return null;
  const t = s.trim();
  return t ? t.split(/\s+/)[0] : null;
}

function isNetworkIssue(err: any) {
  return (
    (typeof navigator !== "undefined" && !navigator.onLine) ||
    err instanceof TypeError ||
    /network|fetch|failed to fetch/i.test(String(err?.message ?? ""))
  );
}

/** True when the URL carries a Supabase password-recovery token (hash or query). */
function isPasswordRecoveryUrl(): boolean {
  if (typeof window === "undefined") return false;
  const { hash, search } = window.location;
  if (hash.includes("type=recovery") || hash.includes("type%3Drecovery")) return true;
  try {
    const params = new URLSearchParams(search);
    if (params.get("type") === "recovery") return true;
    // PKCE flow sometimes lands with ?code=... after the recovery email link
    if (params.has("code") && (params.get("type") === "recovery" || hash.includes("type=recovery"))) return true;
  } catch { /* ignore */ }
  return false;
}

function AuthPage() {
  const router = useRouter();

  const [mode, setMode]               = useState<AuthMode>("signin");
  const [signupPath, setSignupPath]   = useState<SignupPath>("trial");
  const [fullName, setFullName]       = useState("");
  const [email, setEmail]             = useState("");
  const [password, setPassword]       = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPwd, setShowPwd]         = useState(false);
  const [showNewPwd, setShowNewPwd]   = useState(false);
  const [bakeryName, setBakeryName]   = useState("");
  const [invCode, setInvCode]         = useState("");
  const [countryCode, setCC]          = useState("+223");
  const [phone, setPhone]             = useState("");
  const [loading, setLoading]         = useState(false);
  const [flying, setFlying]           = useState(false);
  const [bakerFalling, setBakerFalling] = useState(false);
  const [bakerGreeting, setBakerGreeting] = useState(false);
  const [visibleGreeting, setVisibleGreeting] = useState("");
  const [flightOrigin, setFlightOrigin] = useState<{ x: number; y: number } | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [forgotSent, setForgotSent]   = useState(false);
  const [resolvingSession, setResolvingSession] = useState(true);
  const [routingError, setRoutingError] = useState(false);
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const routingRef = useRef(false);
  const formPanelRef = useRef<HTMLDivElement>(null);
  const flightStartRef = useRef<number | null>(null);
  const bakerFallTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [compactScene, setCompactScene] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches
  );

  useEffect(() => {
    if (!bakerGreeting) {
      setVisibleGreeting("");
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisibleGreeting(BAKER_GREETING);
      return;
    }

    let character = 0;
    setVisibleGreeting("");
    const timer = window.setInterval(() => {
      character += 1;
      setVisibleGreeting(BAKER_GREETING.slice(0, character));
      if (character >= BAKER_GREETING.length) window.clearInterval(timer);
    }, 36);

    return () => window.clearInterval(timer);
  }, [bakerGreeting]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    const update = () => setCompactScene(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => () => {
    if (bakerFallTimerRef.current) clearTimeout(bakerFallTimerRef.current);
  }, []);

  // A single post-auth router for password, Google and invitation flows.
  // Supabase may emit SIGNED_IN before the OAuth callback has finished
  // persisting the session, so the session is always read explicitly first.
  const routeAfterAuth = useCallback(async (user: User) => {
    if (routingRef.current) return;
    routingRef.current = true;
    setRoutingError(false);
    setResolvingSession(true);

    try {
      const pendingJoinToken = sessionStorage.getItem("pending_join_token");
      if (pendingJoinToken) {
        sessionStorage.removeItem("google_auth_pending");
        sessionStorage.removeItem("google_signup_details");
        await router.navigate({
          to: "/join/$token",
          params: { token: pendingJoinToken },
          replace: true,
        });
        return;
      }

      const { data: member, error: memberError } = await supabase
        .from("bakery_members")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (memberError) throw memberError;

      const destination = choosePostAuthDestination({
        hasBakery: Boolean(member),
        isGoogle: isGoogleAuthUser(user),
        pendingJoinToken: null,
      });

      sessionStorage.removeItem("google_auth_pending");
      if (destination !== "setup") sessionStorage.removeItem("google_signup_details");

      if (destination === "setup") {
        await router.navigate({ to: "/auth/setup", replace: true });
      } else {
        await router.navigate({ to: "/dashboard", replace: true });
      }
    } catch {
      routingRef.current = false;
      setResolvingSession(false);
      setRoutingError(true);
      toast.error("Votre session est active, mais son compte n’a pas pu être vérifié. Réessayez.");
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    setRoutingError(false);
    setResolvingSession(true);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
        setResolvingSession(false);
        return;
      }
      // Password sign-in is routed by handleSubmit. Google sign-in is routed
      // here because its redirect happens outside the form's submit handler.
      if (event === "SIGNED_IN" && session?.user && sessionStorage.getItem("google_auth_pending")) {
        void routeAfterAuth(session.user);
      }
    });

    void supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setResolvingSession(false);
          setRoutingError(true);
          return;
        }
        const user = data.session?.user;
        if (!user) {
          routingRef.current = false;
          setResolvingSession(false);
          return;
        }
        if (isPasswordRecoveryUrl()) {
          setMode("reset");
          setResolvingSession(false);
          return;
        }
        void routeAfterAuth(user);
      })
      .catch(() => {
        if (!active) return;
        setResolvingSession(false);
        setRoutingError(true);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [routeAfterAuth, sessionAttempt]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animateLogin = mode === "signin" && !reducedMotion;
    if (animateLogin) {
      const rect = formPanelRef.current?.getBoundingClientRect();
      if (rect) {
        flightStartRef.current = performance.now();
        setFlightOrigin({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
        setFlying(true);
        bakerFallTimerRef.current = setTimeout(() => setBakerFalling(true), BAKER_REACTION_DELAY_MS);
      }
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const tel  = phone.trim() ? `${countryCode} ${phone.trim()}` : null;
        const code = signupPath === "code" ? invCode : "";
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: { bakery_name: bakeryName, invitation_code: code, phone: tel, full_name: fullName.trim() || null },
          },
        });
        if (error) throw error;
        toast.success(
          signupPath === "trial"
            ? "Votre essai gratuit de 7 jours est activé. Vous pouvez à présent vous connecter."
            : "Votre compte a été créé. Vous pouvez à présent vous connecter."
        );
        setMode("signin");

      } else if (mode === "signin") {
        sessionStorage.removeItem("google_auth_pending");
        const { error, data } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (!data.user) throw new Error("Session utilisateur absente");
        let greeting = "Bienvenue, ravi de vous revoir.";
        try {
          const { data: member } = await supabase
            .from("bakery_members").select("full_name, role")
            .eq("user_id", data.user.id).maybeSingle();
          const first = firstNameOf(member?.full_name);
          if (first)
            greeting = `Bienvenue, ${member?.role === "owner" ? "M./Mme " : ""}${first} ! Ravi de vous revoir.`
              .replace(/\s+/g, " ").trim();
        } catch { /* salut générique */ }
        toast.success(greeting);
        if (animateLogin && flightStartRef.current !== null) {
          const remaining = Math.max(0, LOGIN_FLIGHT_MS - (performance.now() - flightStartRef.current));
          if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
        }
        await routeAfterAuth(data.user);

      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth`,
        });
        if (error) throw error;
        setForgotSent(true);

      } else if (mode === "reset") {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw error;
        toast.success("Mot de passe mis à jour. Vous êtes maintenant connecté.");
        router.navigate({ to: "/dashboard" });
      }

    } catch (err: any) {
      if (flightStartRef.current !== null) {
        if (bakerFallTimerRef.current) clearTimeout(bakerFallTimerRef.current);
        bakerFallTimerRef.current = null;
        flightStartRef.current = null;
        setFlying(false);
        setBakerFalling(false);
        setFlightOrigin(null);
      }
      const raw = typeof err?.message === "string" ? err.message : "";
      if (mode === "signup") {
        if (isNetworkIssue(err))
          toast.error("Impossible de créer le compte — vérifiez votre connexion internet.");
        else if (raw.includes("essai gratuit"))
          toast.error("Cette adresse e-mail a déjà bénéficié de l'essai gratuit. Contactez-nous sur WhatsApp.");
        else
          toast.error("Impossible de créer ce compte. Vérifiez les informations saisies.");
      } else if (mode === "signin") {
        if (isNetworkIssue(err))
          toast.error("Impossible de vous connecter — vérifiez votre connexion internet.");
        else
          toast.error("Ces identifiants ne sont pas reconnus. Vérifiez l'e-mail et le mot de passe.");
      } else if (mode === "forgot") {
        toast.error("L'envoi du lien a échoué. Vérifiez l'adresse e-mail saisie.");
      } else if (mode === "reset") {
        toast.error("La mise à jour a échoué. Le lien a peut-être expiré — demandez-en un nouveau.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setGoogleLoading(true);
    try {
      sessionStorage.setItem("google_auth_pending", "1");
      if (mode === "signup") {
        sessionStorage.setItem("google_signup_details", JSON.stringify({
          fullName: fullName.trim(), bakeryName: bakeryName.trim(), phone: phone.trim(), countryCode,
          signupPath, invitationCode: invCode.trim(),
        }));
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth` },
      });
      if (error) throw error;
    } catch {
      sessionStorage.removeItem("google_auth_pending");
      sessionStorage.removeItem("google_signup_details");
      setGoogleLoading(false);
      toast.error("La connexion Google n’a pas pu démarrer. Réessayez dans un instant.");
    }
  }

  const labels: Record<AuthMode, { eyebrow: string; title: string; subtitle: string }> = {
    signin: { eyebrow: "Connexion",            title: "Bon retour",               subtitle: "Accédez à votre boulangerie." },
    signup: { eyebrow: "Créer un compte",      title: "Bienvenue",                subtitle: signupPath === "trial" ? "7 jours pour essayer, sans engagement." : "Ouvrez votre espace en une minute." },
    forgot: { eyebrow: "Mot de passe oublié",  title: "Réinitialiser",            subtitle: "Nous vous enverrons un lien par e-mail." },
    reset:  { eyebrow: "Nouveau mot de passe", title: "Choisissez-en un nouveau", subtitle: "Il doit faire au moins 8 caractères." },
  };
  const { eyebrow, title, subtitle } = labels[mode];

  if (resolvingSession) {
    return (
      <div className="auth-loading-screen grid min-h-screen place-items-center overflow-hidden bg-background px-6">
        <div className="auth-loading-card relative text-center" role="status" aria-live="polite">
          <div className="auth-loading-portal mx-auto grid h-44 w-44 place-items-center sm:h-52 sm:w-52">
            <BaguetteLoader size={164} />
          </div>
          <p className="mt-8 text-caption font-semibold uppercase tracking-[0.24em] text-accent">MonStock</p>
          <p className="mt-2 font-display text-2xl text-foreground">Votre espace se prépare</p>
          <p className="mt-2 text-sm text-muted-foreground">Vérification sécurisée de votre compte…</p>
          <div className="auth-loading-progress mx-auto mt-7 h-1 w-40 overflow-hidden rounded-full bg-secondary" aria-hidden="true"><span className="block h-full w-1/2 rounded-full bg-accent" /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell relative min-h-screen bg-background lg:grid lg:grid-cols-[1.05fr_.95fr]">
      <div className="auth-baker-overlay">
        <Suspense fallback={null}>
          <BakerScene flying={bakerFalling} compact={compactScene} onGreeting={setBakerGreeting} />
        </Suspense>
      </div>
      <div
        className={`auth-baker-speech${bakerGreeting ? " auth-baker-speech--visible" : ""}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        <span aria-hidden="true">{visibleGreeting}</span>
        <span className="sr-only">{bakerGreeting ? BAKER_GREETING : ""}</span>
      </div>
      <aside className="auth-story relative hidden min-h-screen overflow-hidden border-r border-border lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="finance-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative flex items-center gap-3 auth-brand-reveal">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-primary-foreground shadow-[var(--shadow-soft)]"><Wheat className="h-5 w-5" /></div>
          <div><p className="font-display text-lg leading-none">MonStock</p><p className="mt-1 text-caption font-semibold uppercase tracking-[0.22em] text-muted-foreground">Gestion pour boulangeries</p></div>
        </div>

        <div className="relative max-w-xl py-10 auth-story-copy">
          <p className="auth-story-eyebrow text-caption font-semibold uppercase tracking-[0.22em] text-accent">Votre fournil. Vos chiffres. Vos décisions.</p>
          <h2 className="auth-story-title mt-5 font-display text-5xl leading-[1.02] xl:text-6xl">La maîtrise financière commence par des opérations bien suivies.</h2>
          <p className="auth-story-description mt-6 max-w-lg text-base leading-relaxed text-muted-foreground">Retrouvez ventes, coûts matières, pertes et marge brute estimée dans un espace conçu pour la réalité quotidienne de votre boulangerie.</p>
          <div className="auth-benefit-row mt-8 grid grid-cols-3 gap-px overflow-hidden border border-border bg-border">
            {["Marge lisible", "Pertes ciblées", "Stock maîtrisé"].map((item, index) => <div key={item} style={{ animationDelay: `${520 + index * 100}ms` }} className="auth-benefit bg-background/80 px-4 py-4 text-center text-xs font-medium backdrop-blur-sm">{item}</div>)}
          </div>
          <div className="auth-bread-art mt-6 max-w-xs">
            <BaguetteFlourish />
          </div>
        </div>
        <div className="auth-footer relative flex items-center justify-between text-xs text-muted-foreground"><span>© {new Date().getFullYear()} MonStock</span><span>Conçu au Mali</span></div>
      </aside>

      <main className="flex min-h-screen items-start justify-center px-5 py-6 sm:px-8 sm:py-10 lg:items-center lg:overflow-y-auto lg:px-12">
        <div className="auth-form-reveal relative z-10 w-full max-w-md xl:max-w-lg">
          <div className="mb-7 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5"><div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><Wheat className="h-4 w-4" /></div><div><p className="font-display leading-none">MonStock</p><p className="mt-1 text-caption uppercase tracking-[0.2em] text-muted-foreground">Gestion pour boulangeries</p></div></div>
            <span className="rounded-full border border-border bg-card px-3 py-1.5 text-caption font-medium text-muted-foreground">Essai 7 jours</span>
          </div>

          <div ref={formPanelRef} className={`auth-form-panel border border-border bg-card/75 p-5 shadow-[var(--shadow-lift)] backdrop-blur-xl sm:p-8${flying ? " auth-form-panel--folding" : ""}`}>
            <div className="auth-paper-fold" aria-hidden="true">
              <span className="auth-paper-back" />
              <span className="auth-paper-left" />
              <span className="auth-paper-right" />
              <span className="auth-paper-bottom" />
              <span className="auth-paper-crease" />
            </div>
            {(mode === "forgot" || mode === "reset") && (
              <button type="button" onClick={() => { setMode("signin"); setForgotSent(false); }} className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
                <ArrowLeft className="h-4 w-4" /> Retour à la connexion
              </button>
            )}

            <p className="text-caption font-semibold uppercase tracking-[0.22em] text-accent">{eyebrow}</p>
            <h1 className="mt-2 font-display text-4xl">{title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>

            {routingError && (
              <div role="alert" className="mt-5 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
                <p>Impossible de vérifier votre session pour le moment.</p>
                <button
                  type="button"
                  onClick={() => setSessionAttempt((attempt) => attempt + 1)}
                  className="mt-3 min-h-10 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  Réessayer
                </button>
              </div>
            )}

            {mode === "signup" && <TrialPitch active={signupPath === "trial"} />}

            {mode === "signup" && (
              <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-border bg-secondary/60 p-1 text-xs font-medium">
                {(["trial", "code"] as SignupPath[]).map((p) => (
                  <button key={p} type="button" onClick={() => setSignupPath(p)} className={`min-h-10 rounded-md px-3 py-2 transition-all ${signupPath === p ? "bg-card text-foreground shadow-[var(--shadow-soft)]" : "text-muted-foreground hover:text-foreground"}`}>
                    {p === "trial" ? "Essai gratuit" : "Code d'inscription"}
                  </button>
                ))}
              </div>
            )}

            {mode === "forgot" && (forgotSent ? (
              <div className="mt-8 border border-accent/30 bg-accent/10 px-5 py-6 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-accent" /><p className="mt-3 font-display text-xl">Lien envoyé</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Si cette adresse correspond à un compte MonStock, vous recevrez un lien. Vérifiez aussi vos spams.</p>
                <button type="button" onClick={() => { setMode("signin"); setForgotSent(false); }} className="mt-5 text-sm font-medium text-accent underline underline-offset-4">Retour à la connexion</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                <Field label="Votre adresse e-mail" htmlFor="recovery-email"><input id="recovery-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="auth-input mt-1" placeholder="vous@boulangerie.fr" /></Field>
                <SubmitButton loading={loading} label="Envoyer le lien" />
              </form>
            ))}

            {mode === "reset" && (
              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                <div><label htmlFor="new-password" className="text-xs font-medium text-muted-foreground">Nouveau mot de passe</label><div className="relative mt-1"><input id="new-password" type={showNewPwd ? "text" : "password"} required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="auth-input pr-11" placeholder="••••••••" /><EyeToggle show={showNewPwd} onToggle={() => setShowNewPwd((v) => !v)} /></div></div>
                <SubmitButton loading={loading} label="Enregistrer le nouveau mot de passe" />
              </form>
            )}

            {(mode === "signin" || mode === "signup") && (
              <>
              <div className="mt-6 space-y-4">
                <button type="button" onClick={handleGoogleSignIn} disabled={googleLoading || loading}
                  className="btn-press inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground shadow-[var(--shadow-soft)] transition-colors hover:bg-secondary disabled:opacity-60">
                  {googleLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
                  {mode === "signin" ? "Continuer avec Google" : "S’inscrire avec Google"}
                </button>
                <div className="flex items-center gap-3 text-caption text-muted-foreground"><span className="h-px flex-1 bg-border" /><span>ou avec votre e-mail</span><span className="h-px flex-1 bg-border" /></div>
                <p className="text-center text-caption text-muted-foreground">Connexion ou création de compte avec Google.</p>
              </div>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {mode === "signup" && <>
                  <Field label="Votre nom complet" htmlFor="full-name"><input id="full-name" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="auth-input mt-1" placeholder="Aïcha Traoré" /></Field>
                  <Field label="Nom de la boulangerie" htmlFor="bakery-name"><input id="bakery-name" type="text" required value={bakeryName} onChange={(e) => setBakeryName(e.target.value)} className="auth-input mt-1" placeholder="Ma Boulangerie" /></Field>
                  <Field label="Téléphone du gérant" htmlFor="phone"><div className="mt-1 grid grid-cols-[8.5rem_1fr] gap-2"><select aria-label="Indicatif téléphonique" value={countryCode} onChange={(e) => setCC(e.target.value)} className="auth-input px-2">{COUNTRY_CODES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}</select><input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="auth-input min-w-0" placeholder="70 00 00 00" /></div></Field>
                  {signupPath === "code" && <Field label="Code d'inscription" htmlFor="invitation-code"><input id="invitation-code" type="text" required value={invCode} onChange={(e) => setInvCode(e.target.value.trim())} className="auth-input mt-1 uppercase tracking-widest" placeholder="XXXXXX" /><p className="mt-1.5 text-caption text-muted-foreground">Pas de code ? <button type="button" onClick={() => setSignupPath("trial")} className="font-medium text-accent underline underline-offset-2">Essayez gratuitement pendant 7 jours</button></p></Field>}
                  <a href={WA_LINK} target="_blank" rel="noreferrer" className="btn-press flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-3 text-xs font-semibold transition-colors hover:bg-secondary"><WhatsAppIcon /> Échanger avec nous sur WhatsApp</a>
                </>}
                <Field label="Adresse e-mail" htmlFor="email"><input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="auth-input mt-1" placeholder="vous@boulangerie.fr" /></Field>
                <div><div className="flex items-center justify-between"><label htmlFor="password" className="text-xs font-medium text-muted-foreground">Mot de passe</label>{mode === "signin" && <button type="button" onClick={() => setMode("forgot")} className="text-caption font-medium text-accent hover:underline">Mot de passe oublié ?</button>}</div><div className="relative mt-1"><input id="password" type={showPwd ? "text" : "password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="auth-input pr-11" placeholder="••••••••" /><EyeToggle show={showPwd} onToggle={() => setShowPwd((v) => !v)} /></div></div>
                <SubmitButton loading={loading} label={mode === "signin" ? "Accéder à ma boulangerie" : signupPath === "trial" ? "Démarrer mon essai gratuit" : "Créer mon espace"} />
                {mode === "signup" && signupPath === "trial" && <p className="text-center text-caption text-muted-foreground">Sans carte bancaire. Un seul essai gratuit par boulangerie.</p>}
              </form>
              </>
            )}

            {(mode === "signin" || mode === "signup") && <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">{mode === "signin" ? "Nouveau sur MonStock ?" : "Vous avez déjà un compte ?"} <button onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="font-semibold text-foreground underline decoration-accent underline-offset-4">{mode === "signin" ? "Créer un espace" : "Se connecter"}</button></p>}
          </div>
          <p className="mt-5 text-center text-caption leading-relaxed text-muted-foreground lg:hidden">Suivez vos ventes, vos coûts, vos pertes et votre marge depuis un seul espace.</p>
        </div>
      </main>
      <PaperPlaneFlight active={flying} origin={flightOrigin} />
    </div>
  );
}

function GoogleIcon() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.11 7.14-10.16 7.14-17.56Z" />
    <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.83 2.27-8.28 2.27-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
  </svg>;
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return <div><label htmlFor={htmlFor} className="text-xs text-muted-foreground">{label}</label>{children}</div>;
}

function SubmitButton({ loading, label }: { loading: boolean; label: string }) {
  return (
    <button type="submit" disabled={loading}
      className="btn-press btn-shimmer inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-soft)] transition-opacity hover:opacity-95 disabled:opacity-60">
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {label}
    </button>
  );
}

function EyeToggle({ show, onToggle }: { show: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle}
      aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
      className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground transition-colors">
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );
}

function TrialPitch({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="mt-4 rounded-2xl border border-accent/25 bg-accent/5 p-4">
      <p className="text-sm font-medium text-foreground">
        7 jours pour tester MonStock en conditions réelles, gratuitement.
      </p>
      <ul className="mt-2 space-y-1.5">
        {[
          "Suivez vos matières premières et vos recettes dès aujourd'hui",
          "Enregistrez vos fournées et vos ventes en quelques secondes",
          "Aucune carte bancaire, aucun engagement",
        ].map((p) => (
          <li key={p} className="flex items-start gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12.05 21.785h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884z"/>
    </svg>
  );
}
