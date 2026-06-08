import test from "node:test";
import assert from "node:assert/strict";

import { resolveDeviceCameraFocusTarget } from "./deviceCameraFocus.js";

test("resolveDeviceCameraFocusTarget uses the device focus target", () => {
  assert.deepEqual(
    resolveDeviceCameraFocusTarget({
      position: [2, 1, 8],
      focusTarget: [4, 3, 10],
    }),
    [4, 3, 10],
  );
});

test("resolveDeviceCameraFocusTarget falls back to device position when focus target is omitted", () => {
  assert.deepEqual(
    resolveDeviceCameraFocusTarget({
      position: [-2, 0, 8],
      scale: 0.3,
    }),
    [-2, 0.12, 8],
  );
});

test("resolveDeviceCameraFocusTarget keeps following the moved device", () => {
  assert.deepEqual(
    resolveDeviceCameraFocusTarget({
      position: [2, 0, 8],
      currentPosition: [6, 0, 14],
      focusTarget: [4, 3, 10],
    }),
    [8, 3, 16],
  );
});

test("resolveDeviceCameraFocusTarget follows the current animated device position", () => {
  assert.deepEqual(
    resolveDeviceCameraFocusTarget({
      position: [2, 0, 8],
      currentPosition: [6, 0, 14],
      focusTarget: [4, 3, 10],
    }),
    [8, 3, 16],
  );
});
