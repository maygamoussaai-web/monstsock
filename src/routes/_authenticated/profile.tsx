import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getResilientUser } from "@/lib/auth-local";
import {
  useBakery,
  useUpdateBakery,
  useCurrentMember,
  useSubscription,
  useUpdateMemberPhone,
  useDeleteBakery,
} from "@/lib/queries";
import { Field, inputCls, Modal } from "@/components/Modal";
import { User, Pencil, Upload, Save, X, CreditCard, Trash2, MessageCircle, Bell, BellOff, BellRing, Megaphone, CalendarClock, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import {
  pushSupported,
  getPushPermissionState,
  isSubscribedOnThisDevice,
  subscribeToPush,
  unsubscribeFromPush,
  sendTestPush,
} from "@/lib/push";
import {
  announcementsQueryKey,
  computeLocalSubscriptionAlert,
  fetchMyAnnouncements,
  unreadCount,
} from "@/lib/announcements";

export const Route = createFileRoute("/_authenticated/profile")({ component: ProfilePage });

const WA_LINK_ADMIN = "https://wa.me/22360673302?text=Bonjour%2C%20j%27ai%20besoin%20d%27aide%20concernant%20ma%20boulangerie%20sur%20MonStock";

function ProfilePage() {
  const router = useRouter();
  const { data: bakery } = useBakery();
  const { data: member } = useCurrentMember();
  const isOwner = member?.role === "owner";
  const updateBakery = useUpdateBakery();
  const updatePhone = useUpdateMemberPhone();
  const deleteBakery = useDeleteBakery();
  const { data: subscription } = useSubscription(isOwner ? bakery?.id : undefined);

  const { data: user, refetch: refetchUser } = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => await getResilientUser(),
  });

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [bakeryName, setBakeryName] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName((user?.user_metadata as any)?.full_name ?? (user?.user_metadata as any)?.name ?? "");
    setBakeryName(bakery?.name ?? "");
    setLogoUrl((bakery as any)?.logo_url ?? null);
    setPhone(member?.phone ?? "");
  }, [user, bakery, member, editing]);

  async function onPickFile(f: File) {
    if (f.size > 500 * 1024) {
      toast.error("Logo trop volumineux (max 500 Ko).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogoUrl(String(reader.result));
    reader.readAsDataURL(f);
  }

  async function save() {
    if (!bakery) return;
    setSaving(true);
    try {
      if (name && name !== ((user?.user_metadata as any)?.full_name ?? "")) {
        const { error } = await supabase.auth.updateUser({ data: { full_name: name } });
        if (error) throw error;
        await refetchUser();
      }
      const patch: any = {};
      if (isOwner) {
        if (bakeryName && bakeryName !== bakery.name) patch.name = bakeryName;
        if (logoUrl !== ((bakery as any).logo_url ?? null)) patch.logo_url = logoUrl;
      }
      if (Object.keys(patch).length) {
        await new Promise<void>((resolve, reject) =>
          updateBakery.mutate({ id: bakery.id, ...patch }, { onSuccess: () => resolve(), onError: (e) => reject(e) }),
        );
      }
      if (isOwner && phone !== (member?.phone ?? "")) {
        await new Promise<void>((resolve, reject) =>
          updatePhone.mutate(phone, { onSuccess: () => resolve(), onError: (e) => reject(e) }),
        );
      }
      toast.success("Profil mis à jour");
      setEditing(false);
    } catch (e: any) {
      toast.error(e.message ?? "Erreur");
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    if (!bakery) return;
    deleteBakery.mutate(bakery.id, {
      onSuccess: () => {
        setDeleteOpen(false);
        router.navigate({ to: "/auth" });
      },
    });
  }

  const displayName =
    (user?.user_metadata as any)?.full_name ?? (user?.user_metadata as any)?.name ?? "—";
  const currentLogo = (bakery as any)?.logo_url as string | null | undefined;
  const roleLabel =
    member === null ? "Aucune boulangerie" : member === undefined ? "—" : isOwner ? "Gérant" : "Employé";

  return (
    <div className="max-w-5xl mx-auto space-y-6 lg:space-y-8">
      <div>
        <p className="text-caption uppercase tracking-[0.24em] text-muted-foreground">Profil</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl">Votre compte & boulangerie</h1>
      </div>

      <div className="card-elegant p-6 space-y-6">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-secondary overflow-hidden">
            {currentLogo ? (
              <img src={currentLogo} alt="Logo" className="h-full w-full object-cover" />
            ) : (
              <User className="h-7 w-7 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl truncate">{displayName}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="btn-press inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs hover:bg-secondary"
            >
              <Pencil className="h-3.5 w-3.5" /> Modifier
            </button>
          )}
        </div>

        {!editing ? (
          <div className="space-y-3 text-sm">
            <Row label="Nom" value={displayName} />
            <Row label="E-mail" value={user?.email ?? "—"} />
            <Row label="Boulangerie" value={bakery?.name ?? "—"} />
            <Row label="Rôle" value={roleLabel} />
            {isOwner && <Row label="Téléphone" value={member?.phone || "—"} />}
          </div>
        ) : (
          <div className="space-y-4">
            <Field label="Votre nom">
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
            </Field>
            <Field label="E-mail">
              <input value={user?.email ?? ""} disabled className={inputCls + " opacity-60"} />
            </Field>
            {isOwner ? (
              <>
                <Field label="Nom de la boulangerie">
                  <input value={bakeryName} onChange={(e) => setBakeryName(e.target.value)} className={inputCls} />
                </Field>
                <Field label="Téléphone (avec indicatif pays)" hint="Visible et modifiable uniquement par vous.">
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="+223 70 00 00 00" />
                </Field>
                <Field label="Logo de la boulangerie">
                  <div className="flex items-center gap-3">
                    <div className="grid h-16 w-16 place-items-center rounded-xl bg-secondary overflow-hidden shrink-0">
                      {logoUrl ? (
                        <img src={logoUrl} alt="Logo" className="h-full w-full object-cover" />
                      ) : (
                        <User className="h-6 w-6 text-muted-foreground" />
                      )}
                    </div>
                    <button type="button" onClick={() => fileRef.current?.click()} className="btn-press inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs hover:bg-secondary">
                      <Upload className="h-3.5 w-3.5" /> Choisir un fichier
                    </button>
                    {logoUrl && (
                      <button type="button" onClick={() => setLogoUrl(null)} className="inline-flex items-center gap-1 rounded-xl border border-destructive/40 px-3 py-2 text-xs text-destructive hover:bg-destructive/10">
                        <X className="h-3.5 w-3.5" /> Retirer
                      </button>
                    )}
                    <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onPickFile(e.target.files[0])} />
                  </div>
                </Field>
              </>
            ) : (
              <div className="space-y-3 text-sm">
                <Row label="Boulangerie" value={bakery?.name ?? "—"} />
                <p className="text-caption text-muted-foreground">Seul le gérant peut modifier le nom, le logo et le téléphone de la boulangerie.</p>
              </div>
            )}
            <div className="flex gap-2 pt-2">
              <button onClick={() => setEditing(false)} className="flex-1 rounded-xl border border-border py-2.5 text-sm">Annuler</button>
              <button onClick={save} disabled={saving || !bakery} className="btn-press btn-shimmer flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm text-primary-foreground disabled:opacity-50">
                <Save className="h-4 w-4" /> Enregistrer
              </button>
            </div>
          </div>
        )}
      </div>

      {member && <AnnouncementsEntry />}

      {member && bakery && <NotificationsBlock bakeryId={bakery.id} userId={member.user_id} />}

      {isOwner && <SubscriptionBlock sub={subscription} />}

      {isOwner && bakery && (
        <div className="card-elegant p-6 space-y-3">
          <p className="text-caption uppercase tracking-[0.24em] text-muted-foreground">Zone danger</p>
          <p className="text-sm text-muted-foreground">Supprimer définitivement votre boulangerie, vos employés et toutes les données associées.</p>
          <button onClick={() => setDeleteOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-destructive/40 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10">
            <Trash2 className="h-4 w-4" /> Supprimer la boulangerie
          </button>
        </div>
      )}

      <div className="text-center">
        <a href={WA_LINK_ADMIN} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-accent underline underline-offset-2">
          <MessageCircle className="h-3.5 w-3.5" /> Contacter l'équipe MonStock
        </a>
      </div>

      {deleteOpen && bakery && (
        <Modal title="Supprimer la boulangerie" subtitle="Cette action est irréversible" onClose={() => { setDeleteOpen(false); setDeleteConfirmText(""); }}>
          <div className="space-y-4 text-sm">
            <p>Cette action supprimera définitivement :</p>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li>La boulangerie « {bakery.name} »</li>
              <li>Tous les employés et leurs comptes</li>
              <li>Toutes les matières premières, recettes et produits</li>
              <li>Tout l'historique (fournées, ventes, pertes, achats, journal d'activité)</li>
              <li>L'abonnement en cours</li>
            </ul>
            <Field label={`Tapez "${bakery.name}" pour confirmer`}>
              <input value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} className={inputCls} placeholder={bakery.name} />
            </Field>
            <div className="flex gap-2 pt-2">
              <button onClick={() => { setDeleteOpen(false); setDeleteConfirmText(""); }} className="flex-1 rounded-xl border border-border py-2.5 text-sm">Annuler</button>
              <button onClick={confirmDelete} disabled={deleteConfirmText !== bakery.name || deleteBakery.isPending} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-destructive py-2.5 text-sm text-destructive-foreground disabled:opacity-50">
                <Trash2 className="h-4 w-4" /> Supprimer définitivement
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function NotificationsBlock({ bakeryId, userId }: { bakeryId: string; userId: string }) {
  const [supported, setSupported] = useState(true);
  const [subscribed, setSubscribed] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      setSupported(pushSupported());
      setPermission(await getPushPermissionState());
      setSubscribed(await isSubscribedOnThisDevice());
    })();
  }, []);

  async function toggle() {
    setBusy(true);
    try {
      if (subscribed) {
        await unsubscribeFromPush();
        setSubscribed(false);
        toast.success("Notifications désactivées sur cet appareil.");
      } else {
        await subscribeToPush(bakeryId, userId);
        setSubscribed(true);
        setPermission("granted");
        toast.success("Notifications activées sur cet appareil.");
      }
    } catch (e: any) {
      toast.error(e.message ?? "Impossible de modifier les notifications.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    try {
      await sendTestPush();
      toast.success("Notification de test envoyée.");
    } catch (e: any) {
      toast.error(e.message ?? "Erreur lors de l'envoi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card-elegant p-6 space-y-3">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-accent">
          {subscribed ? <BellRing className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-caption uppercase tracking-[0.24em] text-muted-foreground">Notifications</p>
          <p className="mt-0.5 font-display text-lg">{subscribed ? "Activées sur cet appareil" : "Désactivées sur cet appareil"}</p>
        </div>
      </div>
      {!supported ? (
        <p className="text-sm text-muted-foreground">
          Ce navigateur ne prend pas en charge les notifications. Sur iPhone, installez d'abord MonStock sur l'écran d'accueil depuis Safari, puis réessayez depuis l'application installée.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Recevez une alerte directement sur cet appareil (stock bas, à réapprovisionner…), gratuitement, sans SMS ni WhatsApp. À activer sur chaque appareil que vous utilisez.
          </p>
          {permission === "denied" && (
            <p className="text-xs text-destructive">Les notifications sont bloquées pour ce site dans les réglages de votre navigateur. Autorisez-les d'abord là-bas, puis réessayez ici.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button onClick={toggle} disabled={busy || permission === "denied"} className="btn-press inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs hover:bg-secondary disabled:opacity-50">
              {subscribed ? <BellOff className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
              {subscribed ? "Désactiver" : "Activer les notifications"}
            </button>
            {subscribed && (
              <button onClick={test} disabled={busy} className="btn-press inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs hover:bg-secondary disabled:opacity-50">
                Envoyer une notification de test
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function SubscriptionBlock({
  sub,
}: {
  sub: null | undefined | { status: string | null; plan: string | null; trial_end: string | null; subscription_end: string | null };
}) {
  if (!sub) return null;
  const deadline = computeLocalSubscriptionAlert(sub);
  const daysLeft = (iso: string | null) => {
    if (!iso) return 0;
    return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  };

  let label: React.ReactNode;
  let danger = false;
  if (sub.status === "trial") label = `Essai gratuit — encore ${daysLeft(sub.trial_end)} jours`;
  else if (sub.status === "active" && !sub.subscription_end) label = "Accès actif — sans date d’expiration";
  else if (sub.status === "active" && sub.plan === "monthly") label = `Abonnement mensuel — encore ${daysLeft(sub.subscription_end)} jours`;
  else if (sub.status === "active" && sub.plan === "annual") label = `Abonnement annuel — encore ${daysLeft(sub.subscription_end)} jours`;
  else if (sub.status === "expired") {
    label = "Abonnement expiré — accès bloqué";
    danger = true;
  } else if (sub.status === "blocked") {
    label = "Compte bloqué — contactez le support";
    danger = true;
  } else return null;

  return (
    <div className="space-y-3">
      {deadline && (
        <div className="card-elegant overflow-hidden border-accent/30 p-5 ring-1 ring-accent/25">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-caption uppercase tracking-[0.24em] text-accent">Échéance à venir</p>
              <p className="mt-1 font-display text-lg leading-snug">
                {deadline.kind === "trial"
                  ? `Votre essai se termine dans ${deadline.days_remaining} jour${deadline.days_remaining > 1 ? "s" : ""}`
                  : `Votre abonnement se termine dans ${deadline.days_remaining} jour${deadline.days_remaining > 1 ? "s" : ""}`}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Fin le{" "}
                {new Date(deadline.ends_at).toLocaleString("fr-FR", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                . Contactez l'équipe MonStock pour renouveler.
              </p>
            </div>
          </div>
        </div>
      )}
      <div className="card-elegant p-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-accent">
            <CreditCard className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-caption uppercase tracking-[0.24em] text-muted-foreground">Abonnement</p>
            <p className={`mt-0.5 font-display text-lg ${danger ? "text-destructive" : ""}`}>{label}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnnouncementsEntry() {
  const { data, isLoading } = useQuery({
    queryKey: announcementsQueryKey,
    queryFn: fetchMyAnnouncements,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  });
  const unread = unreadCount(data ?? []);
  const prevUnread = useRef<number | null>(null);

  useEffect(() => {
    if (prevUnread.current === null) {
      prevUnread.current = unread;
      return;
    }
    if (unread > (prevUnread.current ?? 0)) {
      const delta = unread - (prevUnread.current ?? 0);
      toast("Nouvelle annonce de l'équipe MonStock", {
        description:
          delta === 1
            ? "Un nouveau message est disponible dans vos annonces."
            : `${delta} nouveaux messages sont disponibles.`,
      });
    }
    prevUnread.current = unread;
  }, [unread]);

  return (
    <Link
      to="/announcements"
      className="card-elegant card-elegant-hover block p-5 sm:p-6 transition-shadow hover:shadow-[var(--shadow-soft)]"
    >
      <div className="flex items-center gap-4">
        <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent/12 text-accent">
          <Megaphone className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 grid min-h-[1.25rem] min-w-[1.25rem] place-items-center rounded-full bg-destructive px-1 text-[0.65rem] font-semibold text-destructive-foreground shadow-sm">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-caption uppercase tracking-[0.24em] text-muted-foreground">Messages MonStock</p>
          <p className="mt-0.5 font-display text-lg">Annonces de l'admin</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {isLoading
              ? "Chargement…"
              : unread > 0
                ? `${unread} non lue${unread > 1 ? "s" : ""} — appuyez pour les consulter`
                : "Consulter les messages de l'équipe MonStock"}
          </p>
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
      </div>
    </Link>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-border/60 py-2">
      <span className="text-muted-foreground">{label}</span>
      <span>{value}</span>
    </div>
  );
}
