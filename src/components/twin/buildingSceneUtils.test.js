import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import {
  createGlowDimensions,
  getLabelAnchorPosition,
  resolveInteractiveBuildingRoot,
} from "./buildingSceneUtils.js";

test("getLabelAnchorPosition places the label above the bounds center", () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(-10, 0, -6),
    new THREE.Vector3(14, 20, 8),
  );

  const anchor = getLabelAnchorPosition(bounds, 4);

  assert.deepEqual(anchor.toArray(), [2, 24, 1]);
});

test("createGlowDimensions expands the shell beyond the source bounds", () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(30, 18, 12),
  );

  const glow = createGlowDimensions(bounds, 1.08);

  assert.equal(glow.size.x > 30, true);
  assert.equal(glow.size.y > 18, true);
  assert.equal(glow.size.z > 12, true);
  assert.deepEqual(glow.center.toArray(), [15, 9, 6]);
});

test("resolveInteractiveBuildingRoot walks up parents until it finds building metadata", () => {
  const root = new THREE.Group();
  root.userData.buildingId = "building-a";

  const child = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));

  root.add(child);
  child.add(mesh);

  assert.equal(resolveInteractiveBuildingRoot(mesh), root);
  assert.equal(resolveInteractiveBuildingRoot(child), root);
  assert.equal(resolveInteractiveBuildingRoot(root), root);
});
