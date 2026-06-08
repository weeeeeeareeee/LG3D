import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import { normalizeDeviceModelOrigin } from "./deviceModelPlacement.js";

test("normalizeDeviceModelOrigin recenters xz and keeps the model base on the ground plane", () => {
  const model = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(2, 4, 6),
    new THREE.MeshBasicMaterial(),
  );

  mesh.position.set(10, 7, 30);
  model.add(mesh);
  model.updateWorldMatrix(true, true);

  normalizeDeviceModelOrigin(model);

  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3()).toArray();

  assert.deepEqual(center.map((value) => Number(value.toFixed(6))), [0, 2, 0]);
  assert.equal(Number(bounds.min.y.toFixed(6)), 0);
});
