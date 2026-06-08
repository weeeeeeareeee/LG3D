import test from "node:test";
import assert from "node:assert/strict";
import { nextTick } from "vue";

import {
  createHudDeviceState,
  getOnlineDevices,
  resolveSelectedDeviceId,
} from "./hudState.js";

const sampleDevices = [
  { id: "device-1", name: "Robot-124", type: "robot", state: "run" },
  { id: "device-2", name: "Dogbot-124", type: "dog", state: "pause" },
  { id: "device-3", name: "UAV-124", type: "uav", state: "run" },
];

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

test("createHudDeviceState defaults to the first online device and can switch selection", async () => {
  const state = createHudDeviceState(sampleDevices);
  await nextTick();

  assert.equal(state.selectedDeviceId.value, "device-1");
  assert.equal(state.selectedDevice.value?.id, "device-1");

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

  state.setSelectedDeviceFocusFrame({ w: 118, h: 86 });
  state.clearSelectedDevice();
  await nextTick();

  assert.equal(state.selectedDeviceFocusFrame.value, null);
});
