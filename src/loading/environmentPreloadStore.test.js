import test from "node:test";
import assert from "node:assert/strict";
import { createEnvironmentPreloadStore } from "./environmentPreloadStore.js";

test("createEnvironmentPreloadStore reuses the same in-flight promise per environment url", async () => {
  const calls = [];
  const store = createEnvironmentPreloadStore({
    load(url) {
      calls.push(url);
      return Promise.resolve({ url });
    },
  });

  const first = store.preload("/daytime.exr");
  const second = store.preload("/daytime.exr");

  assert.equal(first, second);
  await first;
  assert.deepEqual(calls, ["/daytime.exr"]);
});
