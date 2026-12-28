import { test } from "node:test";
import assert from "node:assert/strict";
import { choosePostAuthDestination, isGoogleAuthUser } from "./auth-flow";

test("un compte existant rejoint directement son tableau de bord", () => {
  assert.equal(
    choosePostAuthDestination({ hasBakery: true, isGoogle: true, pendingJoinToken: null }),
    "dashboard",
  );
});

test("un nouveau compte Google passe par la finalisation de sa boulangerie", () => {
  assert.equal(
    choosePostAuthDestination({ hasBakery: false, isGoogle: true, pendingJoinToken: null }),
    "setup",
  );
});

test("une invitation conserve sa destination après la connexion Google", () => {
  assert.equal(
    choosePostAuthDestination({ hasBakery: true, isGoogle: true, pendingJoinToken: "invite-123" }),
    "join",
  );
});

test("un compte e-mail sans boulangerie ne boucle pas vers la finalisation Google", () => {
  assert.equal(
    choosePostAuthDestination({ hasBakery: false, isGoogle: false, pendingJoinToken: null }),
    "dashboard",
  );
});

test("le fournisseur Google est reconnu dans les métadonnées Supabase", () => {
  assert.equal(isGoogleAuthUser({ app_metadata: { provider: "google" } }), true);
  assert.equal(isGoogleAuthUser({ app_metadata: { providers: ["google"] } }), true);
  assert.equal(isGoogleAuthUser({ app_metadata: { provider: "email" } }), false);
});
