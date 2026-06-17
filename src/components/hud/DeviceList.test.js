import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const deviceListSource = readFileSync(
  new URL("./DeviceList.vue", import.meta.url),
  "utf8",
);

test("DeviceList filters online devices by the active scene before type tabs", () => {
  assert.match(deviceListSource, /sceneMode:/);
  assert.match(
    deviceListSource,
    /const sceneDevices = computed\(\(\) => \(\s+onlineDevices\.value\.filter\(\(device\) => \(device\.sceneMode \?\? "outside"\) === props\.sceneMode\)\s+\)\);/,
  );
  assert.match(deviceListSource, /if \(activeFilter\.value === "all"\) return sceneDevices\.value;/);
  assert.match(deviceListSource, /return sceneDevices\.value\.filter\(\(device\) => device\.type === activeFilter\.value\);/);
});

test("DeviceList clears selections that do not belong to the current scene", () => {
  assert.match(deviceListSource, /watch\(\[sceneDevices, selectedDeviceId\]/);
  assert.match(deviceListSource, /!sceneDevices\.value\.some\(\(device\) => device\.id === selectedDeviceId\.value\)/);
  assert.match(deviceListSource, /clearSelectedDevice\(\);/);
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
