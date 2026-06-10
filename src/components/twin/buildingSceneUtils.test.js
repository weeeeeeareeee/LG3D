import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import {
  collectOutlineMeshes,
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

test("collectOutlineMeshes returns every mesh under the interactive building root", () => {
  const root = new THREE.Group();
  root.userData.buildingId = "building-a";

  const shell = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  const nestedGroup = new THREE.Group();
  const nestedMesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());

  nestedGroup.add(nestedMesh);
  root.add(shell);
  root.add(nestedGroup);

  assert.deepEqual(collectOutlineMeshes(root), [shell, nestedMesh]);
});

test("collectOutlineMeshes ignores non-mesh descendants and missing roots", () => {
  const root = new THREE.Group();
  root.userData.buildingId = "building-b";
  root.add(new THREE.Group());

  assert.deepEqual(collectOutlineMeshes(root), []);
  assert.deepEqual(collectOutlineMeshes(null), []);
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
