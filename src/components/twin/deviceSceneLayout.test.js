import test from "node:test";
import assert from "node:assert/strict";

import { buildDeviceSceneEntries } from "./deviceSceneLayout.js";

const devices = [
  {
    id: "device-1",
    name: "Robot-124",
    type: "robot",
    state: "run",
    scene: {
      position: [-8, 0, 16],
      rotation: [0, 0.45, 0],
      scale: 0.6,
      focusTarget: [-8, 2, 16],
      cameraOffset: [12, 8, 12],
    },
  },
  {
    id: "device-2",
    name: "Robot-126",
    type: "robot",
    state: "run",
    scene: {
      position: [24, 0, -12],
      rotation: [0, -0.2, 0],
      scale: 0.6,
      focusTarget: [24, 2.4, -12],
      cameraOffset: [10, 7, 9],
      path: {
        points: [
          [24, 0, -12],
          [18, 0, -4],
          [12, 0, 6],
        ],
        closed: false,
        speed: 1.25,
        tubeRadius: 0.18,
        actions: [
          { type: "pause", pointIndex: 1, durationSeconds: 2 },
        ],
      },
    },
  },
  {
    id: "device-3",
    name: "Dogbot-124",
    type: "dog",
    state: "pause",
    scene: {
      position: [3, 0, 5],
      rotation: [0, 0, 0],
      scale: 0.6,
      focusTarget: [3, 1.4, 5],
      cameraOffset: [8, 5, 7],
    },
  },
  {
    id: "device-4",
    name: "UAV-124",
    type: "uav",
    state: "run",
    scene: {
      position: [6, 9, 20],
      rotation: [0, 1.2, 0],
      scale: 0.6,
      focusTarget: [6, 7, 20],
      cameraOffset: [16, 8, 10],
    },
  },
];

test("buildDeviceSceneEntries creates one entry for each online device", () => {
  assert.deepEqual(
    buildDeviceSceneEntries(devices).map((entry) => entry.deviceId),
    ["device-1", "device-2", "device-3", "device-4"],
  );
});

test("buildDeviceSceneEntries keeps the matching GLB url for each device type", () => {
  const entries = buildDeviceSceneEntries(devices);

  assert.equal(entries.find((entry) => entry.deviceId === "device-1")?.url, "/glb/device/robot-walk.glb");
  assert.equal(entries.find((entry) => entry.deviceId === "device-2")?.url, "/glb/device/robot-walk.glb");
  assert.equal(entries.find((entry) => entry.deviceId === "device-4")?.url, "/glb/device/uav.glb");
});

test("buildDeviceSceneEntries uses each device's fixed scene coordinates", () => {
  const entries = buildDeviceSceneEntries(devices);
  const robot = entries.find((entry) => entry.deviceId === "device-2");

  assert.deepEqual(robot?.position, [24, 0, -12]);
  assert.deepEqual(robot?.rotation, [0, -0.2, 0]);
  assert.equal(robot?.scale, 0.6);
});

test("buildDeviceSceneEntries preserves focus metadata for camera moves", () => {
  const entries = buildDeviceSceneEntries(devices);
  const uav = entries.find((entry) => entry.deviceId === "device-4");

  assert.deepEqual(uav?.focusTarget, [6, 7, 20]);
  assert.deepEqual(uav?.cameraOffset, [16, 8, 10]);
});

test("buildDeviceSceneEntries preserves path metadata for scene layout", () => {
  const entries = buildDeviceSceneEntries(devices);
  const robot = entries.find((entry) => entry.deviceId === "device-2");

  assert.deepEqual(robot?.path, {
    points: [
      [24, 0, -12],
      [18, 0, -4],
      [12, 0, 6],
    ],
    closed: false,
    speed: 1.25,
    tubeRadius: 0.18,
    actions: [
      { type: "pause", pointIndex: 1, durationSeconds: 2 },
    ],
  });
  assert.notStrictEqual(robot?.path, devices[1].scene.path);
  assert.notStrictEqual(robot?.path?.points, devices[1].scene.path.points);
  assert.notStrictEqual(robot?.path?.points[0], devices[1].scene.path.points[0]);
});
