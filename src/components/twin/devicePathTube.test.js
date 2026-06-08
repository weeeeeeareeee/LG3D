import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import { createDevicePathTube } from "./devicePathTube.js";

test("createDevicePathTube builds a TubeGeometry mesh from a curve", () => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(4, 0, 2),
    new THREE.Vector3(8, 0, 0),
  ], true, "centripetal");

  const routeMesh = createDevicePathTube(curve, {
    tubeRadius: 0.18,
    closed: true,
    color: 0x4fd8ff,
  });

  assert.equal(routeMesh.geometry.type, "TubeGeometry");
  assert.equal(routeMesh.material.type, "MeshStandardMaterial");
  assert.equal(routeMesh.renderOrder, 7);
});
