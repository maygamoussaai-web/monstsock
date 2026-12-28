import { supabase } from "@/integrations/supabase/client";

export type MonstockAnnouncement = {
  id: string;
  title: string;
  body: string;
  audience: string;
  bakery_id: string | null;
  published_at: string | null;
  expires_at: string | null;
  read_at: string | null;
  remove_at: string | null;
};

export async function fetchMyAnnouncements(): Promise<MonstockAnnouncement[]> {
  const { data, error } = await supabase.rpc("get_my_monstock_announcements");
  if (error) throw error;
  return (data ?? []) as MonstockAnnouncement[];
}

export async function markAnnouncementRead(announcementId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc("mark_monstock_announcement_read", {
    p_announcement_id: announcementId,
  });
  if (error) throw error;
  return data as string | null;
}

export function isUnread(a: MonstockAnnouncement): boolean {
  return !a.read_at;
}

export function unreadCount(list: MonstockAnnouncement[]): number {
  return list.filter(isUnread).length;
}

export const announcementsQueryKey = ["my-monstock-announcements"] as const;

export function formatAnnouncementDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Fenêtres de rappel d'échéance (alignées console admin). */
export function subscriptionReminderDays(plan: string | null | undefined): number {
  if (plan === "trial") return 1;
  if (plan === "annual") return 14;
  return 3; // monthly & défaut
}

export type LocalSubscriptionAlert = {
  kind: "trial" | "subscription";
  plan: string;
  ends_at: string;
  days_remaining: number;
  reminder_days: number;
};

/**
 * Alerte d'échéance calculée côté client pour la boulangerie de l'utilisateur
 * (essai 1 j, mensuel 3 j, annuel 14 j avant la fin).
 */
export function computeLocalSubscriptionAlert(sub: {
  status: string | null;
  plan: string | null;
  trial_end: string | null;
  subscription_end: string | null;
} | null | undefined): LocalSubscriptionAlert | null {
  if (!sub) return null;
  const status = sub.status ?? "";
  if (status === "blocked" || status === "expired") return null;

  const now = Date.now();
  let endsAt: string | null = null;
  let kind: "trial" | "subscription" = "subscription";
  let plan = sub.plan ?? "monthly";

  if (status === "trial" && sub.trial_end) {
    endsAt = sub.trial_end;
    kind = "trial";
    plan = "trial";
  } else if (status === "active" && sub.subscription_end) {
    endsAt = sub.subscription_end;
    kind = "subscription";
  } else {
    return null;
  }

  const endMs = new Date(endsAt).getTime();
  if (!Number.isFinite(endMs) || endMs <= now) return null;

  const daysRemaining = Math.ceil((endMs - now) / (1000 * 60 * 60 * 24));
  const reminder = subscriptionReminderDays(plan);
  if (daysRemaining > reminder) return null;

  return {
    kind,
    plan,
    ends_at: endsAt,
    days_remaining: daysRemaining,
    reminder_days: reminder,
  };
}
