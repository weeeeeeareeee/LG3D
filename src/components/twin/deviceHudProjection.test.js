import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import { resolveDeviceScreenFrame } from "./deviceHudProjection.js";

test("resolveDeviceScreenFrame projects the model bounds into a screen-space frame", () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(-1, 0, -1),
    new THREE.Vector3(1, 2, 1),
  );
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);

  assert.deepEqual(
    resolveDeviceScreenFrame(bounds, camera, { width: 1000, height: 800 }, {
      padding: 0,
      minWidth: 0,
      minHeight: 0,
      maxWidth: Number.POSITIVE_INFINITY,
      maxHeight: Number.POSITIVE_INFINITY,
    }),
    {
      screenPosition: { x: 500, y: 320 },
      focusFrame: { w: 200, h: 160 },
    },
  );
});

test("resolveDeviceScreenFrame keeps a larger focus frame when the projected model grows", () => {
  const bounds = new THREE.Box3(
    new THREE.Vector3(-2, 0, -2),
    new THREE.Vector3(2, 3, 2),
  );
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);

  const frame = resolveDeviceScreenFrame(bounds, camera, {
    width: 1000,
    height: 800,
  });

  assert.ok(frame.focusFrame.w >= 72);
  assert.ok(frame.focusFrame.h >= 48);
});
