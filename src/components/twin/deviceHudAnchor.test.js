import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import { resolveDeviceHudAnchorWorld } from "./deviceHudAnchor.js";

test("resolveDeviceHudAnchorWorld uses the device bounds center so the HUD frame stays on the model", () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(-2, 0, -1),
    new THREE.Vector3(4, 6, 5),
  );

  assert.deepEqual(
    resolveDeviceHudAnchorWorld(bounds).toArray(),
    [1, 3, 2],
  );
});
