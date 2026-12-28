import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import {
  Megaphone,
  ArrowLeft,
  CheckCheck,
  Clock,
  Sparkles,
  Inbox,
} from "lucide-react";
import {
  announcementsQueryKey,
  fetchMyAnnouncements,
  formatAnnouncementDate,
  isUnread,
  markAnnouncementRead,
  type MonstockAnnouncement,
  unreadCount,
} from "@/lib/announcements";
import { EmptyState, SkeletonRows } from "@/components/Loader";
import { stagger } from "@/components/motion";

export const Route = createFileRoute("/_authenticated/announcements")({
  component: AnnouncementsPage,
});

function AnnouncementsPage() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: announcementsQueryKey,
    queryFn: fetchMyAnnouncements,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });

  const list = query.data ?? [];
  const unread = unreadCount(list);
  const notifiedIds = useRef<Set<string>>(new Set());

  // Toast à l'arrivée de nouvelles annonces non lues (après le premier chargement).
  useEffect(() => {
    if (!query.data) return;
    const fresh = query.data.filter((a) => isUnread(a) && !notifiedIds.current.has(a.id));
    if (fresh.length === 0) {
      query.data.forEach((a) => notifiedIds.current.add(a.id));
      return;
    }
    // Premier chargement : mémoriser sans spammer
    const isFirstPaint = notifiedIds.current.size === 0 && query.data.length > 0;
    query.data.forEach((a) => notifiedIds.current.add(a.id));
    if (isFirstPaint) {
      if (fresh.length > 0) {
        // Un seul toast d'accueil si des non-lus existent déjà
        toast.message(
          fresh.length === 1
            ? "Vous avez 1 annonce non lue de l'équipe MonStock"
            : `Vous avez ${fresh.length} annonces non lues de l'équipe MonStock`,
          { description: "Ouvrez-les ci-dessous pour les marquer comme lues." },
        );
      }
      return;
    }
    for (const a of fresh) {
      toast("Nouvelle annonce de l'équipe MonStock", {
        description: a.title,
        duration: 6000,
      });
    }
  }, [query.data]);

  const markOne = useMutation({
    mutationFn: (id: string) => markAnnouncementRead(id),
    onSuccess: (_readAt, id) => {
      qc.setQueryData<MonstockAnnouncement[]>(announcementsQueryKey, (prev) =>
        (prev ?? []).map((a) =>
          a.id === id
            ? {
                ...a,
                read_at: a.read_at ?? new Date().toISOString(),
                remove_at:
                  a.remove_at ??
                  new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
              }
            : a,
        ),
      );
    },
    onError: (e: Error) => toast.error(e.message || "Impossible de marquer comme lu."),
  });

  const markAll = useMutation({
    mutationFn: async () => {
      const unreadItems = (query.data ?? []).filter(isUnread);
      for (const a of unreadItems) {
        await markAnnouncementRead(a.id);
      }
      return unreadItems.length;
    },
    onSuccess: (n) => {
      qc.invalidateQueries({ queryKey: announcementsQueryKey });
      if (n > 0) toast.success(n === 1 ? "Annonce marquée comme lue" : `${n} annonces marquées comme lues`);
    },
    onError: (e: Error) => toast.error(e.message || "Erreur"),
  });

  const sorted = useMemo(() => {
    return [...list].sort((a, b) => {
      const ua = isUnread(a) ? 0 : 1;
      const ub = isUnread(b) ? 0 : 1;
      if (ua !== ub) return ua - ub;
      return new Date(b.published_at ?? 0).getTime() - new Date(a.published_at ?? 0).getTime();
    });
  }, [list]);

  return (
    <div className="max-w-3xl mx-auto space-y-6 lg:space-y-8">
      <div>
        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour au profil
        </Link>

        <div className="relative mt-4 overflow-hidden rounded-3xl border border-border/60 bg-[var(--gradient-warm)] px-5 py-7 sm:px-8 sm:py-9">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-3xl"
            style={{
              background: "radial-gradient(circle, oklch(0.62 0.11 55 / 0.28), transparent 70%)",
            }}
          />
          <div className="relative flex items-start gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-card shadow-[var(--shadow-soft)] ring-1 ring-border/60 shrink-0">
              <Megaphone className="h-6 w-6 text-accent" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-caption uppercase tracking-[0.28em] text-accent">Messages MonStock</p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl leading-tight">Annonces de l'admin</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {unread > 0
                  ? `${unread} non lue${unread > 1 ? "s" : ""} · disparaît 7 jours après lecture`
                  : "Toutes vos annonces visibles · 7 jours après lecture"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {query.isLoading ? "Chargement…" : `${list.length} annonce${list.length !== 1 ? "s" : ""}`}
        </p>
        {unread > 0 && (
          <button
            type="button"
            disabled={markAll.isPending}
            onClick={() => markAll.mutate()}
            className="btn-press inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs hover:bg-secondary disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Tout marquer comme lu
          </button>
        )}
      </div>

      {query.isLoading && (
        <div className="card-elegant p-6">
          <SkeletonRows rows={4} />
        </div>
      )}

      {query.isError && (
        <div className="card-elegant p-6 text-sm text-destructive">
          Impossible de charger les annonces. Réessayez plus tard.
        </div>
      )}

      {!query.isLoading && !query.isError && sorted.length === 0 && (
        <div className="card-elegant p-8">
          <EmptyState
            icon={Inbox}
            title="Aucune annonce pour le moment"
            description="Les messages de l'équipe MonStock apparaîtront ici. Ils restent visibles 7 jours après votre première lecture."
          />
        </div>
      )}

      <div className="space-y-4">
        {sorted.map((a, i) => (
          <AnnouncementCard
            key={a.id}
            announcement={a}
            index={i}
            onOpen={() => {
              if (isUnread(a)) markOne.mutate(a.id);
            }}
          />
        ))}
      </div>
    </div>
  );
}

function AnnouncementCard({
  announcement: a,
  index,
  onOpen,
}: {
  announcement: MonstockAnnouncement;
  index: number;
  onOpen: () => void;
}) {
  const unread = isUnread(a);

  return (
    <article
      className={`animate-fade-up card-elegant card-elegant-hover overflow-hidden transition-shadow ${
        unread ? "ring-1 ring-accent/35 shadow-[var(--shadow-soft)]" : ""
      }`}
      style={stagger(index)}
      onClick={onOpen}
      onFocus={onOpen}
      role="article"
    >
      <div className="p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                unread ? "bg-accent/15 text-accent" : "bg-secondary text-muted-foreground"
              }`}
            >
              {unread ? <Sparkles className="h-4.5 w-4.5" /> : <Megaphone className="h-4.5 w-4.5" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg sm:text-xl leading-snug break-words">{a.title}</h2>
                {unread && (
                  <span className="inline-flex items-center rounded-full bg-accent/15 px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider text-accent">
                    Nouveau
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Publié le {formatAnnouncementDate(a.published_at)}</span>
                {a.audience === "bakery" && (
                  <span className="rounded-full border border-border px-2 py-0.5">Ciblée</span>
                )}
                {a.audience === "all" && (
                  <span className="rounded-full border border-border px-2 py-0.5">Toutes les boulangeries</span>
                )}
              </p>
            </div>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap break-words">
          {a.body}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
          {a.read_at && (
            <span className="inline-flex items-center gap-1">
              <CheckCheck className="h-3.5 w-3.5" />
              Lu le {formatAnnouncementDate(a.read_at)}
            </span>
          )}
          {a.remove_at && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Visible jusqu'au {formatAnnouncementDate(a.remove_at)}
            </span>
          )}
          {!a.read_at && (
            <span className="text-accent">Ouvrez cette carte pour la marquer comme lue</span>
          )}
        </div>
      </div>
    </article>
  );
}
