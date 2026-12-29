// Fichier à placer à : src/routes/join.$token.tsx (remplace entièrement l'ancien)
import { BaguetteLoader } from "@/components/Loader";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAcceptInvitation } from "@/lib/queries";
import { Loader2, Wheat, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/join/$token")({
  ssr: false,
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: JoinPage,
});

function usePreview(token: string) {
  return useQuery({
    queryKey: ["invite-preview", token],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_invitation_preview" as any, { _token: token });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      return row as { bakery_name: string | null; valid: boolean; reason: string | null };
    },
  });
}

function JoinPage() {
  const { token } = Route.useParams();
  const { data: preview, isLoading } = usePreview(token);
  const [user, setUser] = useState<any>(undefined); // undefined = en cours, null = déconnecté
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accept = useAcceptInvitation();

  useEffect(() => {
    // getSession() consomme la session déjà restaurée par supabase-js au
    // retour de Google, sans transformer une panne réseau en déconnexion.
    void supabase.auth.getSession().then(({ data }) => {
      const authUser = data.session?.user ?? null;
      setUser(authUser);
      if (authUser) sessionStorage.removeItem("pending_join_token");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      if (session?.user) sessionStorage.removeItem("pending_join_token");
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleAccept() {
    try {
      await accept.mutateAsync(token);
      setAccepted(true);
      setTimeout(() => (window.location.href = "/dashboard"), 1200);
    } catch (e: any) {
      setError(e.message ?? "Impossible de rejoindre cette boulangerie.");
    }
  }

  if (isLoading || user === undefined) {
    return <Centered><BaguetteLoader size={40} /></Centered>;
  }

  if (!preview?.valid) {
    return (
      <Centered>
        <XCircle className="mx-auto h-8 w-8 text-destructive" />
        <p className="mt-3 text-sm text-muted-foreground">{preview?.reason ?? "Ce lien n'est plus valide."}</p>
      </Centered>
    );
  }

  if (accepted) {
    return (
      <Centered>
        <CheckCircle2 className="mx-auto h-8 w-8 text-accent" />
        <p className="mt-3 text-sm">Bienvenue chez {preview.bakery_name} ! Redirection…</p>
      </Centered>
    );
  }

  if (!user) {
    return <RegisterOrLogin token={token} bakeryName={preview.bakery_name ?? ""} onAuthed={() => {}} />;
  }

  return (
    <Centered>
      <div className="grid h-12 w-12 mx-auto place-items-center rounded-2xl bg-primary text-primary-foreground">
        <Wheat className="h-6 w-6" />
      </div>
      <h1 className="mt-4 font-display text-2xl">Rejoindre {preview.bakery_name}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Vous êtes connecté en tant que {user.email}. Confirmez pour rejoindre l'équipe de cette boulangerie en tant qu'employé.
      </p>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      <button
        onClick={handleAccept}
        disabled={accept.isPending}
        className="btn-press btn-shimmer mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground disabled:opacity-60"
      >
        {accept.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Accepter l'invitation
      </button>
    </Centered>
  );
}

function RegisterOrLogin({ token, bakeryName }: { token: string; bakeryName: string; onAuthed: () => void }) {
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function continueWithGoogle() {
    setLoading(true);
    sessionStorage.setItem("pending_join_token", token);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/join/${token}` },
      });
      if (error) throw error;
    } catch {
      sessionStorage.removeItem("pending_join_token");
      setLoading(false);
      toast.error("La connexion Google n’a pas pu démarrer. Réessayez dans un instant.");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        // Pas de bakery_name transmis : le trigger handle_new_user ne crée aucune boulangerie pour cet utilisateur.
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${window.location.origin}/join/${token}`, data: { full_name: name } },
        });
        if (error) throw error;
        toast.success("Compte créé. Vérifiez vos emails si la confirmation est requise, puis revenez sur ce lien.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err: any) {
      toast.error(err.message ?? "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Centered wide>
      <div className="grid h-12 w-12 mx-auto place-items-center rounded-2xl bg-primary text-primary-foreground">
        <Wheat className="h-6 w-6" />
      </div>
      <h1 className="mt-4 font-display text-2xl">Vous êtes invité(e) chez {bakeryName}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {mode === "signup"
          ? "Créez votre compte employé pour rejoindre l'équipe."
          : "Connectez-vous pour rejoindre l'équipe."}
      </p>
      <button type="button" onClick={continueWithGoogle} disabled={loading} className="btn-press mt-6 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground shadow-[var(--shadow-soft)] hover:bg-secondary disabled:opacity-60">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
        Continuer avec Google
      </button>
      <div className="mt-4 flex items-center gap-3 text-caption text-muted-foreground"><span className="h-px flex-1 bg-border" /><span>ou avec votre e-mail</span><span className="h-px flex-1 bg-border" /></div>
      <form onSubmit={submit} className="mt-6 space-y-3 text-left">
        {mode === "signup" && (
          <div>
            <label className="text-xs text-muted-foreground">Votre nom</label>
            <input
              required value={name} onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:border-accent"
              placeholder="Aïcha Traoré"
            />
          </div>
        )}
        <div>
          <label className="text-xs text-muted-foreground">Email</label>
          <input
            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Mot de passe</label>
          <input
            type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-input bg-card px-4 py-3 text-sm outline-none focus:border-accent"
          />
        </div>
        <button
          type="submit" disabled={loading}
          className="btn-press btn-shimmer w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "signup" ? "Créer mon compte" : "Se connecter"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        {mode === "signup" ? "Déjà un compte ?" : "Pas encore de compte ?"}{" "}
        <button onClick={() => setMode(mode === "signup" ? "signin" : "signup")} className="underline underline-offset-4">
          {mode === "signup" ? "Se connecter" : "Créer un compte"}
        </button>
      </p>
    </Centered>
  );
}

function GoogleIcon() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.11 7.14-10.16 7.14-17.56Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.83 2.27-8.28 2.27-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>;
}

function Centered({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-6">
      <div className={`text-center ${wide ? "max-w-sm w-full" : "max-w-sm"}`}>{children}</div>
    </div>
  );
}
