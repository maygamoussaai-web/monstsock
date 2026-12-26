export type AccessSubscription = {
  status: string | null;
  server_active: boolean;
};

// An empty response is only absence after a second read with the same session.
export async function confirmMembership<T>(
  read: () => Promise<T | null>,
  verifySession: () => Promise<void>,
): Promise<T | null> {
  const member = await read();
  if (member !== null) return member;
  await verifySession();
  return read();
}

export function decideAccess(input: {
  member: object | null | undefined;
  subscription: AccessSubscription | null | undefined;
  online: boolean;
  memberVerified: boolean;
  subscriptionVerified: boolean;
  failed: boolean;
  timedOut: boolean;
}): "allow" | "loading" | "unavailable" | "no-bakery" | "blocked" | "expired" {
  const { member, subscription, online, memberVerified, subscriptionVerified, failed, timedOut } = input;
  if (online && member === null && memberVerified) return "no-bakery";
  if (member && subscription) {
    if (online && (!memberVerified || !subscriptionVerified)) {
      if (subscription.server_active) return "allow";
      return failed || timedOut ? "unavailable" : "loading";
    }
    if (subscription.status === "blocked") return "blocked";
    if (subscription.status === "expired" || !subscription.server_active) return "expired";
    return "allow";
  }
  return !online || failed || timedOut ? "unavailable" : "loading";
}