import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { registerServiceWorker } from "./pwa-register";

const original = new Map<string, PropertyDescriptor | undefined>();
for (const key of ["window", "document", "navigator"]) {
  original.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
}

afterEach(() => {
  for (const [key, descriptor] of original) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

function setup(readyState: string, framed = false) {
  const registrations: string[] = [];
  const events: { callback: () => void; options: unknown }[] = [];
  const win = {
    self: {}, top: {},
    addEventListener: (_name: string, callback: () => void, options: unknown) => {
      events.push({ callback, options });
    },
  };
  if (!framed) win.top = win.self;
  Object.defineProperty(globalThis, "window", { configurable: true, value: win });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { readyState } });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {
    serviceWorker: {
      register: async (path: string) => { registrations.push(path); },
    },
  } });
  return { registrations, events };
}

test("install the offline worker even when page load already finished", () => {
  const { registrations, events } = setup("complete");
  registerServiceWorker();
  assert.deepEqual(registrations, ["/push-sw.js"]);
  assert.equal(events.length, 0);
});

test("before page load, install the worker through a one-time listener", () => {
  const { registrations, events } = setup("loading");
  registerServiceWorker();
  assert.equal(registrations.length, 0);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0]?.options, { once: true });
  events[0]?.callback();
  assert.deepEqual(registrations, ["/push-sw.js"]);
});

test("do not install the worker in the editor iframe", () => {
  const { registrations, events } = setup("complete", true);
  registerServiceWorker();
  assert.equal(registrations.length, 0);
  assert.equal(events.length, 0);
});