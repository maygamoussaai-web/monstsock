import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Wheat } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/setup")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Finaliser votre boulangerie — MonStock" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "description", content: "Finalisez votre espace MonStock après la connexion Google." },
      { property: "og:title", content: "Finaliser votre boulangerie — MonStock" },
      { property: "og:description", content: "Configurez votre boulangerie et commencez à suivre vos opérations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GoogleSignupSetup,
});

const COUNTRY_CODES = [
  { code: "+223", label: "🇲🇱 +223 (Mali)" },
  { code: "+225", label: "🇨🇮 +225 (Côte d'Ivoire)" },
  { code: "+221", label: "🇸🇳 +221 (Sénégal)" },
  { code: "+226", label: "🇧🇫 +226 (Burkina Faso)" },
  { code: "+228", label: "🇹🇬 +228 (Togo)" },
  { code: "+229", label: "🇧🇯 +229 (Bénin)" },
  { code: "+227", label: "🇳🇪 +227 (Niger)" },
  { code: "+224", label: "🇬🇳 +224 (Guinée)" },
  { code: "+33", label: "🇫🇷 +33 (France)" },
];

type SignupDetails = {
  fullName?: string;
  bakeryName?: string;
  phone?: string;
  countryCode?: string;
  signupPath?: "trial" | "code";
  invitationCode?: string;
};

function getSavedDetails(): SignupDetails {
  try {
    return JSON.parse(sessionStorage.getItem("google_signup_details") ?? "{}");
  } catch {
    return {};
  }
}

function GoogleSignupSetup() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [bakeryName, setBakeryName] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+223");
  const [signupPath, setSignupPath] = useState<"trial" | "code">("trial");
  const [invitationCode, setInvitationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const saved = getSavedDetails();
    void (async () => {
      try {
        setLoadError(false);
        setReady(false);
        // getSession() attends l'initialisation de supabase-js, y compris
        // l'échange PKCE du retour Google. Aucun appel réseau supplémentaire
        // ne doit transformer une session en cours de restauration en échec.
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const authUser = sessionData.session?.user ?? null;
        if (!active) return;
        if (!authUser) {
          sessionStorage.removeItem("google_auth_pending");
          setLoadError(true);
          return;
        }
        const { data: member, error: memberError } = await supabase
          .from("bakery_members")
          .select("user_id")
          .eq("user_id", authUser.id)
          .maybeSingle();
        if (memberError) throw memberError;
        if (!active) return;
        if (member) {
          sessionStorage.removeItem("google_auth_pending");
          sessionStorage.removeItem("google_signup_details");
          router.navigate({ to: "/dashboard", replace: true });
          return;
        }
        const metadata = authUser.user_metadata ?? {};
        const providerFirst = String(metadata.given_name ?? "").trim();
        const providerLast = String(metadata.family_name ?? "").trim();
        const providerParts = String(metadata.full_name ?? "")
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        const savedParts = String(saved.fullName ?? "")
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        setFirstName(providerFirst || savedParts[0] || providerParts[0] || "");
        setLastName(
          providerLast || savedParts.slice(1).join(" ") || providerParts.slice(1).join(" ") || "",
        );
        setBakeryName(saved.bakeryName ?? "");
        setPhone(saved.phone ?? "");
        setCountryCode(saved.countryCode ?? "+223");
        setSignupPath(saved.signupPath ?? "trial");
        setInvitationCode(saved.invitationCode ?? "");
        sessionStorage.removeItem("google_auth_pending");
        setReady(true);
      } catch (error) {
        console.error("Google signup setup could not load", error);
        if (active) {
          toast.error("Impossible de charger la session Google. Rechargez cette page ou reconnectez-vous.");
          setReady(false);
          setLoadError(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [router, loadAttempt]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.rpc("complete_google_signup", {
        _full_name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        _bakery_name: bakeryName.trim(),
        _phone: `${countryCode} ${phone.trim()}`,
        _invitation_code: signupPath === "code" ? invitationCode.trim().toUpperCase() : undefined,
      });
      if (error) throw error;
      sessionStorage.removeItem("google_auth_pending");
      sessionStorage.removeItem("google_signup_details");
      toast.success(
        signupPath === "trial"
          ? "Votre boulangerie est créée. Votre essai gratuit de 7 jours commence."
          : "Votre boulangerie et votre accès sont configurés.",
      );
      await router.navigate({ to: "/dashboard", replace: true });
    } catch (error: any) {
      const message = String(error?.message ?? "");
      if (message.includes("déjà bénéficié") || message.includes("trial"))
        toast.error(
          "Cette adresse a déjà utilisé son essai gratuit. Choisissez un code d'inscription.",
        );
      else if (message.includes("Code d'inscription"))
        toast.error("Ce code est invalide ou a déjà été utilisé.");
      else
        toast.error("Impossible de finaliser le compte. Vérifiez les informations puis réessayez.");
    } finally {
      setLoading(false);
    }
  }

  async function cancelSignup() {
    sessionStorage.removeItem("google_auth_pending");
    sessionStorage.removeItem("google_signup_details");
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      toast.error("Impossible d’annuler maintenant. Réessayez dans un instant.");
      return;
    }
    await router.navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="auth-shell min-h-screen bg-background lg:grid lg:grid-cols-[1.05fr_.95fr]">
      <aside className="auth-story relative hidden min-h-screen overflow-hidden border-r border-border lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          className="finance-grid pointer-events-none absolute inset-0 opacity-40"
          aria-hidden="true"
        />
        <div className="relative flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Wheat className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-lg leading-none">MonStock</p>
            <p className="mt-1 text-caption font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Gestion pour boulangeries
            </p>
          </div>
        </div>
        <div className="relative max-w-xl py-10">
          <p className="text-caption font-semibold uppercase tracking-[0.22em] text-accent">
            Votre fournil. Vos chiffres. Vos décisions.
          </p>
          <h2 className="mt-5 font-display text-5xl leading-[1.02] xl:text-6xl">
            Votre espace de boulangerie, prêt à démarrer.
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground">
            Votre identité Google est confirmée. Ajoutez les détails de votre établissement pour
            ouvrir votre espace MonStock.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-px overflow-hidden border border-border bg-border">
            {["Marge lisible", "Pertes ciblées", "Stock maîtrisé"].map((item) => (
              <div
                key={item}
                className="bg-background/80 px-3 py-4 text-center text-xs font-medium backdrop-blur-sm"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-muted-foreground">
          © {new Date().getFullYear()} MonStock · Conçu au Mali
        </div>
      </aside>
      <main className="flex min-h-screen items-start justify-center px-5 py-6 sm:px-8 sm:py-10 lg:items-center lg:overflow-y-auto lg:px-12">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-7 flex items-center gap-2.5 lg:hidden">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Wheat className="h-4 w-4" />
            </div>
            <div>
              <p className="font-display leading-none">MonStock</p>
              <p className="mt-1 text-caption uppercase tracking-[0.2em] text-muted-foreground">
                Gestion pour boulangeries
              </p>
            </div>
          </div>
          <section className="auth-form-panel relative border border-border bg-card/75 p-5 shadow-[var(--shadow-lift)] backdrop-blur-xl sm:p-8">
            <button
              type="button"
              onClick={() => void cancelSignup()}
              className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> Annuler
            </button>
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-xs text-muted-foreground">
              <GoogleIcon />
              <span>Identité confirmée par Google</span>
              <CheckCircle2 className="ml-auto h-4 w-4 text-accent" />
            </div>
            <p className="text-caption font-semibold uppercase tracking-[0.22em] text-accent">
              Dernière étape
            </p>
            <h1 className="mt-2 font-display text-4xl">Votre boulangerie</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Vos nom et prénom sont préremplis depuis votre profil Google. Aucun mot de passe
              Google ne nous est communiqué.
            </p>
            {!ready ? (
              loadError ? (
                <div className="mt-6 rounded-lg border border-border bg-background p-5 text-center">
                  <p className="text-sm text-foreground">La session Google n’a pas pu être vérifiée.</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Vérifiez votre connexion, puis relancez la vérification ou reconnectez-vous.
                  </p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                      className="min-h-10 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                    >Réessayer</button>
                    <button
                      type="button"
                      onClick={() => {
                        sessionStorage.removeItem("google_auth_pending");
                        router.navigate({ to: "/auth", replace: true });
                      }}
                      className="min-h-10 rounded-lg border border-border px-4 py-2 text-sm"
                    >Retour à la connexion</button>
                  </div>
                </div>
              ) : (
                <div className="grid min-h-56 place-items-center" role="status" aria-label="Restauration de la session Google">
                  <Loader2 className="h-6 w-6 animate-spin text-accent" />
                </div>
              )
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Prénom" htmlFor="google-first-name">
                    <input
                      id="google-first-name"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="auth-input mt-1"
                      autoComplete="given-name"
                    />
                  </Field>
                  <Field label="Nom" htmlFor="google-last-name">
                    <input
                      id="google-last-name"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="auth-input mt-1"
                      autoComplete="family-name"
                    />
                  </Field>
                </div>
                <Field label="Téléphone" htmlFor="google-phone">
                  <div className="mt-1 grid grid-cols-[5.2rem_1fr] gap-2">
                    <select
                      aria-label="Indicatif téléphonique"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="auth-input px-2"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code}
                        </option>
                      ))}
                    </select>
                    <input
                      id="google-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="auth-input min-w-0 px-2"
                      placeholder="70 00 00 00"
                      autoComplete="tel-national"
                    />
                  </div>
                </Field>
                <Field label="Nom de la boulangerie" htmlFor="google-bakery">
                  <input
                    id="google-bakery"
                    required
                    value={bakeryName}
                    onChange={(e) => setBakeryName(e.target.value)}
                    className="auth-input mt-1"
                    placeholder="Ma Boulangerie"
                    autoComplete="organization"
                  />
                </Field>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-secondary/60 p-1 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setSignupPath("trial")}
                    className={`min-h-10 rounded-md px-3 py-2 transition-all ${signupPath === "trial" ? "bg-card text-foreground shadow-[var(--shadow-soft)]" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Essai gratuit · 7 jours
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignupPath("code")}
                    className={`min-h-10 rounded-md px-3 py-2 transition-all ${signupPath === "code" ? "bg-card text-foreground shadow-[var(--shadow-soft)]" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    J’ai un code
                  </button>
                </div>
                {signupPath === "code" && (
                  <Field label="Code d'inscription" htmlFor="google-code">
                    <input
                      id="google-code"
                      type="text"
                      required
                      value={invitationCode}
                      onChange={(e) => setInvitationCode(e.target.value.toUpperCase())}
                      className="auth-input mt-1 uppercase tracking-widest"
                      placeholder="XXXXXX"
                    />
                  </Field>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-press btn-shimmer inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-soft)] disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {signupPath === "trial"
                    ? "Créer ma boulangerie"
                    : "Valider mon code et continuer"}
                </button>
                <p className="text-center text-caption leading-relaxed text-muted-foreground">
                  Sans carte bancaire. Votre adresse Google sert à vous connecter à MonStock.
                </p>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="text-xs text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5 shrink-0">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.11 7.14-10.16 7.14-17.56Z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.83 2.27-8.28 2.27-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
      />
    </svg>
  );
}
