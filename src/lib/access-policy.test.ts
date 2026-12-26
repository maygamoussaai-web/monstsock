import { test } from "node:test";
import assert from "node:assert/strict";
import { confirmMembership, decideAccess } from "./access-policy";

const verified = {
  member: { user_id: "demo" },
  subscription: { status: "active", server_active: true },
  online: true, memberVerified: true, subscriptionVerified: true,
  failed: false, timedOut: false,
};

test("an active subscription opens the app, including unlimited demo access", () => {
  assert.equal(decideAccess(verified), "allow");
});
test("a valid free trial opens the app", () => {
  assert.equal(decideAccess({ ...verified, subscription: { status: "trial", server_active: true } }), "allow");
});
test("an empty cached member is not confirmed absence", () => {
  assert.equal(decideAccess({ ...verified, member: null, memberVerified: false, subscription: undefined }), "loading");
});
test("server-confirmed absence shows the no-bakery screen", () => {
  assert.equal(decideAccess({ ...verified, member: null, subscription: undefined }), "no-bakery");
});
test("a network failure is not absence or subscription expiry", () => {
  assert.equal(decideAccess({ ...verified, member: undefined, subscription: undefined, failed: true, memberVerified: false }), "unavailable");
});
test("timeout without cached access does not unlock the app", () => {
  assert.equal(decideAccess({ ...verified, member: undefined, subscription: undefined, timedOut: true }), "unavailable");
});
test("a cached expired subscription must be refreshed before blocking online", () => {
  assert.equal(decideAccess({ ...verified, subscription: { status: "expired", server_active: false }, subscriptionVerified: false }), "loading");
});
test("a server-confirmed expired subscription is refused", () => {
  assert.equal(decideAccess({ ...verified, subscription: { status: "trial", server_active: false } }), "expired");
});
test("a server-confirmed administrative block is refused", () => {
  assert.equal(decideAccess({ ...verified, subscription: { status: "blocked", server_active: false } }), "blocked");
});
test("previously confirmed cached access remains usable offline", () => {
  assert.equal(decideAccess({ ...verified, online: false, failed: true, memberVerified: false, subscriptionVerified: false }), "allow");
});
test("a transient empty response is reread with the same verified session", async () => {
  let reads = 0;
  let checks = 0;
  const member = { user_id: "demo" };
  assert.equal(await confirmMembership(async () => ++reads === 1 ? null : member, async () => { checks++; }), member);
  assert.equal(reads, 2);
  assert.equal(checks, 1);
});
test("a failed session verification must never become no-bakery", async () => {
  await assert.rejects(confirmMembership(async () => null, async () => { throw new Error("Session indisponible"); }));
});