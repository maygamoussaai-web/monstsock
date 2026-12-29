import { useState, useEffect } from "react";
import { createFileRoute, Outlet, redirect, Link, useRouter, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import {
  LayoutDashboard, Package2, Croissant, Flame, ShoppingBag,
  LineChart, History, LogOut, Wheat, Layers, User, Users, Lock, MessageCircle, CloudUpload,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useBakery, useCurrentMember, useSubscription, useOfflineQueueSync } from "@/lib/queries";
import { BaguetteLoader } from "@/components/Loader";
import { OfflineBanner } from "@/components/OfflineBanner";
import { AppBackground } from "@/components/AppBackground";
import { usePendingCount } from "@/lib/offline-queue";
import { clearPersistedQueryCache } from "@/lib/query-persist";
import { getResilientUser, isOffline } from "@/lib/auth-local";
import { usePrefetchOfflineEssentials } from "@/lib/offline-prefetch";
import { useOnlineStatus } from "@/lib/offline";
import { decideAccess } from "@/lib/access-policy";

const SUPPORT_WA_URL =
  "https://wa.me/22360673302?text=Bonjour%2C%20je%20souhaite%20obtenir%20un%20code%20d%27inscription%20pour%20MonStock";
const ADMIN_WA_URL =
  "https://wa.me/22360673302?text=Bonjour%2C%20mon%20acc%C3%A8s%20%C3%A0%20MonStock%20est%20bloqu%C3%A9%2Fexpir%C3%A9%2C%20pouvez-vous%20m%27aider%20%3F";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  beforeLoad: async () => {
    const user = await getResilientUser();
    if (!user) throw redirect({ to: "/auth" });
    return { user };
  },
  component: AuthedLayout,
});

export async function requireOwner() {
  const user = await getResilientUser();
  if (!user) throw redirect({ to: "/auth" });
  if (isOffline()) return;

  const { data: member, error } = await supabase
    .from("bakery_members")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !member || member.role !== "owner") {
    throw redirect({ to: "/dashboard" });
  }
}

const nav = [
  { to: "/dashboard",       label: "Tableau de bord", icon: LayoutDashboard },
  { to: "/raw-materials",   label: "Matières",         icon: Package2 },
  { to: "/products",        label: "Produits",         icon: Croissant },
  { to: "/batch-templates", label: "Modèles",          icon: Layers },
  { to: "/batches",         label: "Fournées",         icon: Flame },
  { to: "/sales",           label: "Ventes",           icon: ShoppingBag },
  { to: "/finance",         label: "Finances",         icon: LineChart },
  { to: "/history",         label: "Historique",       icon: History },
] as const;

function AnimatedLoadingBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <style>{`
        @keyframes ms-blob-a {
          0%, 100% { transform: translate(-6%, -4%) scale(1); }
          50%      { transform: translate(4%, 6%) scale(1.12); }
        }
        @keyframes ms-blob-b {
          0%, 100% { transform: translate(5%, 3%) scale(1); }
          50%      { transform: translate(-6%, -5%) scale(1.08); }
        }
        @keyframes ms-blob-c {
          0%, 100% { transform: translate(0%, 6%) scale(1); }
          50%      { transform: translate(3%, -6%) scale(1.15); }
        }
        .ms-blob-a { animation: ms-blob-a 14s ease-in-out infinite; }
        .ms-blob-b { animation: ms-blob-b 18s ease-in-out infinite; }
        .ms-blob-c { animation: ms-blob-c 16s ease-in-out infinite; }
      `}</style>
      <div
        className="ms-blob-a absolute -top-1/4 -left-1/4 h-[60vmax] w-[60vmax] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, #e8b06b55 0%, transparent 70%)" }}
      />
      <div
        className="ms-blob-b absolute -bottom-1/4 -right-1/4 h-[55vmax] w-[55vmax] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, #a8541f3d 0%, transparent 70%)" }}
      />
      <div
        className="ms-blob-c absolute top-1/3 right-1/4 h-[40vmax] w-[40vmax] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, #c97c3d33 0%, transparent 70%)" }}
      />
    </div>
  );
}

function NoBakeryScreen({ onSignOut, onRetry }: { onSignOut: () => void; onRetry: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-6">
      <div className="max-w-sm w-full text-center animate-fade-up">
        <div className="grid h-16 w-16 mx-auto place-items-center rounded-2xl bg-secondary">
          <Wheat className="h-8 w-8 text-muted-foreground" />
        </div>
        <h1 className="mt-6 font-display text-2xl">Aucune boulangerie</h1>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          Votre compte n'est rattaché à aucune boulangerie.
          Pour accéder à l'application, rejoignez une boulangerie via le lien d'invitation de votre gérant,
          ou créez un nouveau compte gérant avec un code d'inscription.
        </p>
        <div className="mt-8 space-y-3">
          <button onClick={onRetry} className="btn-press w-full rounded-xl border border-border px-4 py-3 text-sm">
            Réessayer la vérification
          </button>
          <a
            href={SUPPORT_WA_URL}
            target="_blank"
            rel="noreferrer"
            className="btn-press btn-shimmer flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground"
          >
            Obtenir un code d'inscription
          </a>
          <button
            onClick={onSignOut}
            className="btn-press w-full rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground hover:bg-secondary"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    </div>
  );
}

function SuspendedScreen({
  status,
  onSignOut,
}: {
  status: "blocked" | "expired";
  onSignOut: () => void;
}) {
  const isBlocked = status === "blocked";
  return (
    <div className="grid min-h-screen place-items-center bg-background px-6">
      <div className="max-w-sm w-full text-center animate-fade-up">
        <div className="grid h-16 w-16 mx-auto place-items-center rounded-2xl bg-destructive/10">
          <Lock className="h-8 w-8 text-destructive" />
        </div>
        <h1 className="mt-6 font-display text-2xl text-destructive">
          {isBlocked ? "Accès bloqué" : "Abonnement expiré"}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          {isBlocked
            ? "L'accès à cette boulangerie a été suspendu par l'administrateur de la plateforme. Vos données restent conservées. Contactez l'équipe MonStock pour rétablir l'accès."
            : "L'abonnement de cette boulangerie a expiré. Vos données restent conservées. Contactez l'équipe MonStock pour le renouveler."}
        </p>
        <div className="mt-8 space-y-3">
          <a
            href={ADMIN_WA_URL}
            target="_blank"
            rel="noreferrer"
            className="btn-press btn-shimmer flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground"
          >
            <MessageCircle className="h-4 w-4" />
            Contacter l'équipe MonStock
          </a>
          <button
            onClick={onSignOut}
            className="btn-press w-full rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground hover:bg-secondary"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    </div>
  );
}

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  const router = useRouter();
  const qc = useQueryClient();
  useOfflineQueueSync();
  usePrefetchOfflineEssentials();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const { data: bakery } = useBakery();
  const memberQuery = useCurrentMember();
  const currentMember = memberQuery.data;
  const subscriptionQuery = useSubscription(
    currentMember?.bakery_id ?? undefined
  );
  const subscription = subscriptionQuery.data;

  const isOwner = currentMember?.role === "owner";
  const navItems = isOwner
    ? [...nav, { to: "/staff" as const, label: "Mon personnel", icon: Users }]
    : nav;

  const { pending, failed } = usePendingCount();
  const pendingTotal = pending + failed;
  const online = useOnlineStatus();

  const [accessCheckTimedOut, setAccessCheckTimedOut] = useState(false);
  useEffect(() => {
    setAccessCheckTimedOut(false);
    const t = setTimeout(() => setAccessCheckTimedOut(true), 4000);
    return () => clearTimeout(t);
  }, [user.id, online, memberQuery.isFetching, subscriptionQuery.isFetching]);

  async function retryAccess() {
    setAccessCheckTimedOut(false);
    await memberQuery.refetch();
    await subscriptionQuery.refetch();
  }

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await clearPersistedQueryCache();
    await supabase.auth.signOut();
    router.navigate({ to: "/auth", replace: true });
  }

  const decision = decideAccess({
    member: currentMember,
    subscription,
    online,
    memberVerified: memberQuery.isFetchedAfterMount && !memberQuery.isFetching && !memberQuery.isError,
    subscriptionVerified: subscriptionQuery.isFetchedAfterMount && !subscriptionQuery.isFetching && !subscriptionQuery.isError,
    failed: memberQuery.isError || (!!currentMember && subscriptionQuery.isError),
    timedOut: accessCheckTimedOut,
  });

  if (decision === "loading") {
    return (
      <div className="relative grid min-h-screen place-items-center overflow-hidden bg-background">
        <AnimatedLoadingBackground />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <BaguetteLoader />
          <p className="text-sm text-muted-foreground animate-pulse">Chargement…</p>
        </div>
      </div>
    );
  }

  if (decision === "no-bakery") {
    return <NoBakeryScreen onSignOut={signOut} onRetry={retryAccess} />;
  }

  if (decision === "unavailable") {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6">
        <div className="w-full max-w-sm text-center">
          <h1 className="font-display text-2xl">Vérification indisponible</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {online ? "Impossible de confirmer votre accès pour le moment. Cela ne signifie pas que votre abonnement est expiré." : "Les informations d’accès ne sont pas encore disponibles sur cet appareil. Connectez-vous au réseau pour les récupérer."}
          </p>
          <button onClick={retryAccess} className="btn-press mt-6 w-full rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground">Réessayer la vérification</button>
          <button onClick={signOut} className="btn-press mt-3 w-full rounded-xl border border-border px-4 py-3 text-sm">Se déconnecter</button>
        </div>
      </div>
    );
  }

  if (decision === "blocked" || decision === "expired") {
    return <SuspendedScreen status={decision} onSignOut={signOut} />;
  }

  return (
    <div className="min-h-screen bg-background">
      <AppBackground />
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <OfflineBanner />
        <div className="mx-auto flex page-frame items-center justify-center pt-2">
          <p
            className="text-2xl sm:text-3xl text-accent"
            style={{ fontFamily: "var(--font-brand)" }}
          >
            MonStock
          </p>
        </div>
        <div className="mx-auto flex page-frame items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[var(--shadow-soft)]">
              <Wheat className="h-5 w-5" />
            </div>
            <div className="hidden sm:block">
              <p className="font-display text-lg leading-none text-foreground">MonStock</p>
              <p className="text-caption uppercase tracking-[0.22em] text-muted-foreground truncate max-w-[220px]">
                {bakery?.name ?? "Ma boulangerie"}
              </p>
            </div>
          </Link>

          <nav className="hidden 2xl:flex items-center gap-0.5">
            {navItems.map((item) => {
              const active = pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap rounded-full px-2.5 py-2.5 text-sm font-medium transition-all duration-200 hover:-translate-y-0.5 ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {pendingTotal > 0 && (
              <Link
                to="/sync"
                title="Actions à synchroniser"
                className="btn-press relative inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs text-foreground hover:bg-secondary"
              >
                <CloudUpload className="h-3.5 w-3.5 icon-pop" />
                <span className="hidden sm:inline">À synchroniser</span>
                <span
                  className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-caption font-medium ${
                    failed > 0
                      ? "bg-destructive text-destructive-foreground"
                      : "bg-accent text-accent-foreground"
                  }`}
                >
                  {pendingTotal}
                </span>
              </Link>
            )}
            <Link
              to="/profile"
              className="btn-press inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs text-foreground hover:bg-secondary"
              title="Profil"
            >
              <User className="h-3.5 w-3.5 icon-pop" />
              <span className="hidden sm:inline">Profil</span>
            </Link>
            <button
              onClick={signOut}
              className="btn-press inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs text-foreground hover:bg-secondary"
            >
              <LogOut className="h-3.5 w-3.5 icon-pop" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>

        <nav className="2xl:hidden flex items-center gap-1.5 overflow-x-auto px-4 pb-3 sm:px-6 lg:px-8">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`btn-press inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-caption lg:px-4 lg:py-2 lg:text-sm ${
                  active ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main key={pathname} className="mx-auto page-frame px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12 animate-page-in">
        <Outlet />
      </main>

      <footer className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        MonStock · Gestion pour boulangeries artisanales
      </footer>
    </div>
  );
}
