import test from "node:test";
import assert from "node:assert/strict";
import { nextTick } from "vue";
import dashboardData from "./dashboardData.js";

import {
  DEVICE_SCENE_PATH_STORAGE_KEY,
  applyStoredDeviceScenePaths,
  createHudDeviceState,
  getOnlineDevices,
  readStoredDeviceScenePaths,
  resolveSelectedDeviceId,
  saveDeviceScenePathToStorage,
  updateDeviceScenePathInState,
} from "./hudState.js";

const sampleDevices = [
  { id: "device-1", name: "Robot-124", type: "robot", state: "run" },
  { id: "device-2", name: "Dogbot-124", type: "dog", state: "pause" },
  { id: "device-3", name: "UAV-124", type: "uav", state: "run" },
];

function createMemoryStorage(initialEntries = {}) {
  const entries = new Map(Object.entries(initialEntries));

  return {
    getItem(key) {
      return entries.has(key) ? entries.get(key) : null;
    },
    setItem(key, value) {
      entries.set(key, String(value));
    },
  };
}

test("getOnlineDevices keeps only run devices", () => {
  assert.deepEqual(
    getOnlineDevices(sampleDevices).map((device) => device.id),
    ["device-1", "device-3"],
  );
});

test("resolveSelectedDeviceId keeps the current online selection and falls back to the first online device", () => {
  assert.equal(resolveSelectedDeviceId(sampleDevices, "device-3"), "device-3");
  assert.equal(resolveSelectedDeviceId(sampleDevices, "device-2"), "device-1");
  assert.equal(resolveSelectedDeviceId([{ id: "device-4", state: "pause" }], "device-4"), null);
});

test("createHudDeviceState defaults to no selected device and can switch selection", async () => {
  const state = createHudDeviceState(sampleDevices);
  await nextTick();

  assert.equal(state.selectedDeviceId.value, null);
  assert.equal(state.selectedDevice.value, null);

  state.selectDevice("device-3");
  await nextTick();

  assert.equal(state.selectedDeviceId.value, "device-3");
  assert.equal(state.selectedDevice.value?.id, "device-3");
});

test("createHudDeviceState falls back when the selected device goes offline", async () => {
  const state = createHudDeviceState(sampleDevices);
  state.selectDevice("device-3");
  await nextTick();

  state.pauseDevice("device-3");
  await nextTick();

  assert.deepEqual(
    state.onlineDevices.value.map((device) => device.id),
    ["device-1"],
  );
  assert.equal(state.selectedDeviceId.value, "device-1");
  assert.equal(state.selectedDevice.value?.id, "device-1");
});

test("createHudDeviceState keeps no selection after the user clears it", async () => {
  const state = createHudDeviceState(sampleDevices);
  await nextTick();

  state.clearSelectedDevice();
  await nextTick();

  assert.equal(state.selectedDeviceId.value, null);
  assert.equal(state.selectedDevice.value, null);
});

test("createHudDeviceState stores the selected device screen position for HUD follow", async () => {
  const state = createHudDeviceState(sampleDevices);
  await nextTick();

  state.setSelectedDeviceScreenPosition({ x: 320, y: 180 });

  assert.deepEqual(state.selectedDeviceScreenPosition.value, { x: 320, y: 180 });
});

test("createHudDeviceState clears the HUD follow position after the user clears selection", async () => {
  const state = createHudDeviceState(sampleDevices);
  await nextTick();

  state.selectDevice("device-1");
  await nextTick();
  state.setSelectedDeviceScreenPosition({ x: 320, y: 180 });
  state.clearSelectedDevice();
  await nextTick();

  assert.equal(state.selectedDeviceScreenPosition.value, null);
});

test("createHudDeviceState stores the selected device focus frame for model-driven HUD focus", async () => {
  const state = createHudDeviceState(sampleDevices);
  await nextTick();

  state.setSelectedDeviceFocusFrame({ w: 118, h: 86 });

  assert.deepEqual(state.selectedDeviceFocusFrame.value, { w: 118, h: 86 });
});

test("createHudDeviceState clears the focus frame after the user clears selection", async () => {
  const state = createHudDeviceState(sampleDevices);
  await nextTick();

  state.selectDevice("device-1");
  await nextTick();
  state.setSelectedDeviceFocusFrame({ w: 118, h: 86 });
  state.clearSelectedDevice();
  await nextTick();

  assert.equal(state.selectedDeviceFocusFrame.value, null);
});

test("createHudDeviceState clones scene.path data for devices", async () => {
  const devicesWithPath = [
    {
      id: "device-1",
      name: "Robot-124",
      type: "robot",
      state: "run",
      scene: {
        position: [-8.5, 0.04, 18.2],
        rotation: [0, 0.45, 0],
        scale: 0.6,
        path: {
          points: [
            [-8.5, 0.04, 18.2],
            [-4.2, 0.04, 12.1],
            [1.8, 0.04, 6.6],
          ],
          closed: true,
          speed: 2.4,
          tubeRadius: 0.18,
        },
      },
    },
  ];

  const state = createHudDeviceState(devicesWithPath);
  await nextTick();

  assert.deepEqual(state.devices.value[0].scene.path, {
    points: [
      [-8.5, 0.04, 18.2],
      [-4.2, 0.04, 12.1],
      [1.8, 0.04, 6.6],
    ],
    closed: true,
    speed: 2.4,
    tubeRadius: 0.18,
  });
  assert.notEqual(state.devices.value[0].scene.path, devicesWithPath[0].scene.path);
  assert.notEqual(state.devices.value[0].scene.path.points, devicesWithPath[0].scene.path.points);

  devicesWithPath[0].scene.path.points[0][0] = 99;

  assert.equal(state.devices.value[0].scene.path.points[0][0], -8.5);
});

test("createHudDeviceState initializes devices when scene has no path", async () => {
  const devicesWithoutPath = [
    {
      id: "device-1",
      name: "Robot-124",
      type: "robot",
      state: "run",
      scene: {
        position: [-8.5, 0.04, 18.2],
        rotation: [0, 0.45, 0],
        scale: 0.6,
      },
    },
  ];

  const state = createHudDeviceState(devicesWithoutPath);
  await nextTick();

  assert.equal(state.selectedDeviceId.value, null);
  assert.equal(state.devices.value[0].scene.path, null);
});

test("createHudDeviceState falls back to null for invalid scene.path points", async () => {
  const devicesWithInvalidPath = [
    {
      id: "device-1",
      name: "Robot-124",
      type: "robot",
      state: "run",
      scene: {
        position: [-8.5, 0.04, 18.2],
        rotation: [0, 0.45, 0],
        scale: 0.6,
        path: {
          points: "invalid",
          closed: true,
          speed: 2.4,
          tubeRadius: 0.18,
        },
      },
    },
    {
      id: "device-2",
      name: "Dogbot-124",
      type: "dog",
      state: "run",
      scene: {
        position: [-18.2, 0.04, 6.5],
        rotation: [0, 0.18, 0],
        scale: 0.6,
        path: {
          closed: false,
          speed: 2.1,
          tubeRadius: 0.16,
        },
      },
    },
  ];

  const state = createHudDeviceState(devicesWithInvalidPath);
  await nextTick();

  assert.equal(state.devices.value[0].scene.path, null);
  assert.equal(state.devices.value[1].scene.path, null);
});

test("dashboardData assigns closed stadium loops with type-based start sections for online devices", () => {
  const onlineDevices = dashboardData.devices.filter((device) => device.state === "run");

  assert.equal(onlineDevices.length > 0, true);

  onlineDevices.forEach((device) => {
    assert.equal(device.scene.path.closed, true);
    assert.deepEqual(device.scene.position, device.scene.path.points[0]);
  });

  const robot = onlineDevices.find((device) => device.type === "robot");
  const dogs = onlineDevices.filter((device) => device.type === "dog");
  const uav = onlineDevices.find((device) => device.type === "uav");

  assert.ok(robot.scene.position[0] > -8);
  assert.ok(robot.scene.position[2] > 12);

  dogs.forEach((device) => {
    assert.ok(device.scene.position[0] > 24);
    assert.ok(device.scene.position[2] < 0);
  });

  assert.ok(uav.scene.position[0] < -8);
  assert.ok(uav.scene.position[1] > 10);
});

test("updateDeviceScenePathInState rewrites the device position, focus target, and path from recorded points", async () => {
  const state = createHudDeviceState([{
    id: "device-1",
    name: "Robot-124",
    type: "robot",
    state: "run",
    scene: {
      position: [0, 0.04, 0],
      rotation: [0, 0, 0],
      scale: 0.6,
      focusTarget: [0, 2.6, 0],
      cameraOffset: [16, 9, 15],
      path: {
        points: [
          [0, 0.04, 0],
          [6, 0.04, 2],
        ],
        closed: true,
        speed: 2.4,
        tubeRadius: 0.18,
      },
    },
  }]);
  await nextTick();

  updateDeviceScenePathInState(state.devices.value, "device-1", {
    points: [
      [12, 0.04, -8],
      [16, 0.04, -4],
      [20, 0.04, 0],
    ],
    closed: false,
    speed: 2.4,
    tubeRadius: 0.18,
  });
  await nextTick();

  assert.deepEqual(state.devices.value[0].scene.position, [12, 0.04, -8]);
  assert.deepEqual(state.devices.value[0].scene.focusTarget, [12, 2.6, -8]);
  assert.deepEqual(state.devices.value[0].scene.path, {
    points: [
      [12, 0.04, -8],
      [16, 0.04, -4],
      [20, 0.04, 0],
    ],
    closed: false,
    speed: 2.4,
    tubeRadius: 0.18,
  });
});

test("saveDeviceScenePathToStorage persists device routes by id", () => {
  const storage = createMemoryStorage();
  const path = {
    points: [
      [1, 0.04, 2],
      [3, 0.04, 4],
    ],
    closed: false,
    speed: 2.4,
    tubeRadius: 0.18,
  };

  assert.equal(saveDeviceScenePathToStorage("device-1", path, storage), true);
  assert.deepEqual(JSON.parse(storage.getItem(DEVICE_SCENE_PATH_STORAGE_KEY)), {
    "device-1": path,
  });
});

test("readStoredDeviceScenePaths ignores invalid stored routes", () => {
  const storage = createMemoryStorage({
    [DEVICE_SCENE_PATH_STORAGE_KEY]: JSON.stringify({
      "device-1": {
        points: [
          [1, 0.04, 2],
          [3, 0.04, 4],
        ],
        closed: false,
        speed: 2.4,
        tubeRadius: 0.18,
      },
      "device-2": {
        points: "invalid",
      },
    }),
  });

  assert.deepEqual(readStoredDeviceScenePaths(storage), {
    "device-1": {
      points: [
        [1, 0.04, 2],
        [3, 0.04, 4],
      ],
      closed: false,
      speed: 2.4,
      tubeRadius: 0.18,
    },
  });
});

test("applyStoredDeviceScenePaths restores permanent routes onto device scenes", () => {
  const devices = [{
    id: "device-1",
    name: "Robot-124",
    type: "robot",
    state: "run",
    scene: {
      position: [0, 0.04, 0],
      rotation: [0, 0, 0],
      scale: 0.6,
      focusTarget: [0, 2.6, 0],
      path: null,
    },
  }];

  applyStoredDeviceScenePaths(devices, {
    "device-1": {
      points: [
        [8, 0.04, 9],
        [12, 0.04, 13],
      ],
      closed: false,
      speed: 2.4,
      tubeRadius: 0.18,
    },
  });

  assert.deepEqual(devices[0].scene.position, [8, 0.04, 9]);
  assert.deepEqual(devices[0].scene.focusTarget, [8, 2.6, 9]);
  assert.deepEqual(devices[0].scene.path.points, [
    [8, 0.04, 9],
    [12, 0.04, 13],
  ]);
});
