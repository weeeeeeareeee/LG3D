import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import {
  createGlowBandLayout,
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

test("createGlowBandLayout keeps the inner glow edge flush with the building bounds", () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(10, 2, 20),
    new THREE.Vector3(40, 26, 56),
  );

  const { verticalBands, groundBands } = createGlowBandLayout(bounds, {
    spread: 5,
    groundHeight: 1.6,
    groundLift: 0.2,
  });

  assert.equal(verticalBands.length, 4);
  assert.equal(groundBands.length, 4);

  const [frontBand, backBand, leftBand, rightBand] = verticalBands;

  assert.equal(frontBand.center.z + (frontBand.size.z / 2), bounds.min.z);
  assert.equal(backBand.center.z - (backBand.size.z / 2), bounds.max.z);
  assert.equal(leftBand.center.x + (leftBand.size.x / 2), bounds.min.x);
  assert.equal(rightBand.center.x - (rightBand.size.x / 2), bounds.max.x);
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
