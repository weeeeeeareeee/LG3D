import test from "node:test";
import assert from "node:assert/strict";
import {
  clampProgress,
  createLoaderGate,
  getAssetProgress,
} from "./loaderState.js";

test("getAssetProgress counts failed assets as completed", () => {
  assert.equal(
    getAssetProgress({ total: 6, loaded: 4, failed: 2 }),
    100,
  );
});

test("clampProgress keeps values inside 0-100", () => {
  assert.equal(clampProgress(-10), 0);
  assert.equal(clampProgress(38.4), 38.4);
  assert.equal(clampProgress(140), 100);
});

test("createLoaderGate waits for both assets and minimum duration", () => {
  const gate = createLoaderGate({ minDurationMs: 3000, timeoutMs: 12000 });

  gate.markAssetsDone();
  assert.equal(gate.canFinishAt(2500), false);
  assert.equal(gate.canFinishAt(3000), true);
});

test("createLoaderGate allows timeout exit even when assets are unfinished", () => {
  const gate = createLoaderGate({ minDurationMs: 3000, timeoutMs: 12000 });

  assert.equal(gate.canFinishAt(11999), false);
  assert.equal(gate.canFinishAt(12000), true);
});
