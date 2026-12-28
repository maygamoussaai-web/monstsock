export type AuthUserLike = {
  app_metadata?: {
    provider?: string | null;
    providers?: string[] | null;
  } | null;
};

export function isGoogleAuthUser(user: AuthUserLike): boolean {
  const metadata = user.app_metadata;
  return metadata?.provider === "google" || Boolean(metadata?.providers?.includes("google"));
}

export type PostAuthDestination = "dashboard" | "setup" | "join";

export function choosePostAuthDestination({
  hasBakery,
  isGoogle,
  pendingJoinToken,
}: {
  hasBakery: boolean;
  isGoogle: boolean;
  pendingJoinToken?: string | null;
}): PostAuthDestination {
  if (pendingJoinToken) return "join";
  if (hasBakery) return "dashboard";
  return isGoogle ? "setup" : "dashboard";
}
