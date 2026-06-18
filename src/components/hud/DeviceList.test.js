import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const deviceListSource = readFileSync(
  new URL("./DeviceList.vue", import.meta.url),
  "utf8",
);

test("DeviceList shows online devices from all scenes before type tabs", () => {
  assert.doesNotMatch(deviceListSource, /sceneMode:/);
  assert.doesNotMatch(deviceListSource, /sceneDevices/);
  assert.match(deviceListSource, /if \(activeFilter\.value === "all"\) return onlineDevices\.value;/);
  assert.match(deviceListSource, /return onlineDevices\.value\.filter\(\(device\) => device\.type === activeFilter\.value\);/);
});

test("DeviceList emits locate requests so the 3D scene can switch environments", () => {
  assert.match(deviceListSource, /const emit = defineEmits\(\["device-locate"\]\);/);
  assert.match(deviceListSource, /emit\("device-locate", device\.id\);/);
  assert.doesNotMatch(deviceListSource, /selectDevice/);
});

test("DeviceList keeps pause and shutdown actions separate", () => {
  assert.match(deviceListSource, /pauseDeviceAction\(device\.id\);/);
  assert.match(deviceListSource, /shutdownDevice\(device\.id\);/);
  assert.match(deviceListSource, /function handleIconClick\(\)\s*\{\}/);
  assert.match(deviceListSource, /@click\.stop="handlePause\(device\)"/);
  assert.match(deviceListSource, /@click\.stop="handleShutdown\(device\)"/);
  assert.match(deviceListSource, /@click\.stop="handleIconClick"/);
});

test("DeviceList switches the pause button icon when a device action is paused", () => {
  assert.match(deviceListSource, /device\.actionPaused \? hudIcons\.actionPlay : hudIcons\.actionPause/);
  assert.match(deviceListSource, /device\.actionPaused \? '恢复设备行动' : '暂停设备行动'/);
  assert.match(deviceListSource, /\.el-button\.is-paused/);
});

test("DeviceList selects devices only from the location icon", () => {
  assert.doesNotMatch(deviceListSource, /@click="handleSelect\(device\)"/);
  assert.match(deviceListSource, /v-if="icon\.src === hudIcons\.actionLocation"/);
  assert.match(deviceListSource, /class="device-item__icon-button locate"/);
  assert.match(deviceListSource, /:class="\{ 'is-selected': selectedDeviceId === device\.id \}"/);
  assert.match(deviceListSource, /@click\.stop="handleSelect\(device\)"/);
  assert.match(deviceListSource, /\.device-item__icon-button\.locate\.is-selected/);
  assert.doesNotMatch(deviceListSource, /\.device-item\.is-selected/);
});

test("DeviceList marks the network icon as connected green", () => {
  assert.match(deviceListSource, /:class="\{ network: icon\.src === hudIcons\.actionSignal \}"/);
  assert.match(deviceListSource, /\.device-item__icon-button\.network :deep\(\.hud-icon\)/);
  assert.match(deviceListSource, /rgb\(48 212 84 \/ 58%\)/);
});
