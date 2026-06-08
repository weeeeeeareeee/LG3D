import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import { createDevicePathTube } from "./devicePathTube.js";

test("createDevicePathTube builds a blue arrow route group from a curve", () => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(4, 0, 2),
    new THREE.Vector3(8, 0, 0),
  ], true, "centripetal");

  const routeGroup = createDevicePathTube(curve, {
    tubeRadius: 0.18,
    closed: true,
    color: 0x4fd8ff,
  });

  assert.equal(routeGroup.type, "Group");
  assert.equal(routeGroup.renderOrder, 20);
  assert.equal(routeGroup.children.length, 1);
  assert.equal(routeGroup.children[0].isInstancedMesh, true);
  assert.equal(routeGroup.children[0].renderOrder, 20);
  assert.equal(routeGroup.children[0].material.type, "MeshStandardMaterial");
  assert.equal(routeGroup.children[0].userData.routeIcon, "svg-arrow");
  assert.equal(routeGroup.children[0].material.color.getHex(), 0x4fd8ff);
  assert.equal(routeGroup.children[0].material.depthWrite, false);
  assert.equal(routeGroup.children[0].material.polygonOffset, true);
  assert.ok(routeGroup.children[0].material.polygonOffsetFactor < 0);
  assert.ok(routeGroup.children[0].count > 1);
});
