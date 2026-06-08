import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import {
  createExpandedShellGeometry,
  createHoverShadowLayers,
  getHoverShellOffset,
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

test("getHoverShellOffset scales with the building size and stays clamped", () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(30, 18, 12),
  );

  const offset = getHoverShellOffset(bounds, {
    ratio: 0.02,
    minOffset: 0.35,
    maxOffset: 1.1,
  });

  assert.equal(offset, 0.6);
});

test("getHoverShellOffset uses clamp bounds for very small and large buildings", () => {
  const tinyBounds = new THREE.Box3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(2, 3, 1),
  );
  const hugeBounds = new THREE.Box3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(200, 120, 140),
  );

  assert.equal(getHoverShellOffset(tinyBounds), 0.35);
  assert.equal(getHoverShellOffset(hugeBounds), 1.1);
});

test("createHoverShadowLayers returns the document-aligned single-shell glow setup", () => {
  const layers = createHoverShadowLayers();

  assert.equal(layers.length, 1);
  assert.equal(layers[0].color, "#0a46ff");
  assert.equal(layers[0].offsetScale, 1);
  assert.equal(layers[0].opacity < 0.4, true);
  assert.equal(layers[0].feather < 0.8, true);
  assert.equal(layers[0].glowIntensity <= 2.2, true);
});

test("createExpandedShellGeometry offsets vertices outward along their normals", () => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0], 3));

  const expanded = createExpandedShellGeometry(geometry, 0.5);
  const position = expanded.getAttribute("position");

  assert.deepEqual(Array.from(position.array), [0, 0.5, 0]);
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
