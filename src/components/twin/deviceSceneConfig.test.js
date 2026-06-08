import test from "node:test";
import assert from "node:assert/strict";

import { DEVICE_MODEL_DEFS } from "./deviceSceneConfig.js";

test("DEVICE_MODEL_DEFS exposes the three device scene models with stable transforms", () => {
  assert.equal(DEVICE_MODEL_DEFS.length, 3);

  assert.deepEqual(
    DEVICE_MODEL_DEFS.map((device) => device.type),
    ["robot", "dog", "uav"],
  );

  DEVICE_MODEL_DEFS.forEach((device) => {
    assert.match(device.url, /^\/glb\/device\/.+\.glb$/);
    assert.equal(device.position.length, 3);
    assert.equal(device.rotation.length, 3);
    assert.equal(typeof device.scale, "number");
    assert.equal(device.scale > 0, true);
  });
});

test("DEVICE_MODEL_DEFS keeps the aerial device above the ground devices", () => {
  const robot = DEVICE_MODEL_DEFS.find((device) => device.type === "robot");
  const dog = DEVICE_MODEL_DEFS.find((device) => device.type === "dog");
  const uav = DEVICE_MODEL_DEFS.find((device) => device.type === "uav");

  assert.ok(robot);
  assert.ok(dog);
  assert.ok(uav);
  assert.equal(robot.position[1] < 0.1, true);
  assert.equal(dog.position[1] < 0.1, true);
  assert.equal(uav.position[1] > robot.position[1], true);
  assert.equal(uav.position[1] > dog.position[1], true);
});

test("DEVICE_MODEL_DEFS keeps compact base scales for device scenes", () => {
  const scales = Object.fromEntries(
    DEVICE_MODEL_DEFS.map((device) => [device.type, device.scale]),
  );

  assert.equal(scales.robot, 0.6);
  assert.equal(scales.dog, 0.6);
  assert.equal(scales.uav, 0.6);
});
