import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const twinDashboardViewSource = readFileSync(
  new URL("./TwinDashboardView.vue", import.meta.url),
  "utf8",
);

test("TwinDashboardView uses the requested hover glow default values", () => {
  assert.match(twinDashboardViewSource, /const hoverShellOffsetRatio = ref\(0\.02\);/);
  assert.match(twinDashboardViewSource, /const hoverShellOpacity = ref\(0\.1\);/);
  assert.match(twinDashboardViewSource, /const hoverShellFeather = ref\(0\.6\);/);
  assert.match(twinDashboardViewSource, /const hoverShellGlowIntensity = ref\(0\.8\);/);
  assert.match(twinDashboardViewSource, /const hoverBloomStrength = ref\(0\.2\);/);
  assert.match(twinDashboardViewSource, /const hoverBloomRadius = ref\(0\.2\);/);
  assert.match(twinDashboardViewSource, /const hoverBloomThreshold = ref\(0\.2\);/);
});

test("TwinDashboardView only lerps the camera target when following a selected device", () => {
  assert.match(twinDashboardViewSource, /controls\.target\.lerp\(deviceFocusTarget\.target, 0\.1\);/);
  assert.doesNotMatch(twinDashboardViewSource, /camera\.position\.lerp\(deviceFocusTarget\./);
});

test("TwinDashboardView does not draw a BoxHelper outline for selected devices", () => {
  assert.doesNotMatch(twinDashboardViewSource, /new THREE\.BoxHelper\(/);
  assert.doesNotMatch(twinDashboardViewSource, /helper\.visible = deviceId === selectedDeviceId\.value/);
});

test("TwinDashboardView renders arrow routes only for the selected device", () => {
  assert.match(twinDashboardViewSource, /createDevicePathTube/);
  assert.match(twinDashboardViewSource, /selectedDeviceId\.value !== deviceId/);
});

test("TwinDashboardView supports recording device routes by clicking the scene ground", () => {
  assert.match(twinDashboardViewSource, /appendRecordedPathPoint/);
  assert.match(twinDashboardViewSource, /pathRecordingGround/);
  assert.match(twinDashboardViewSource, /raycaster\.intersectObject\(pathRecordingGround, false\)/);
  assert.match(twinDashboardViewSource, /intersectPlane/);
  assert.match(twinDashboardViewSource, /stopImmediatePropagation/);
  assert.match(twinDashboardViewSource, /style\.pointerEvents = "none"/);
});

test("TwinDashboardView saves recorded device routes permanently", () => {
  assert.match(twinDashboardViewSource, /saveSelectedDeviceScenePath\(nextPath\)/);
  assert.match(twinDashboardViewSource, /已保存为当前设备永久线路/);
});

test("TwinDashboardView exposes route recording controls", () => {
  assert.match(twinDashboardViewSource, /路线记录/);
  assert.match(twinDashboardViewSource, /开始记录/);
  assert.match(twinDashboardViewSource, /撤销/);
  assert.match(twinDashboardViewSource, /清空/);
  assert.match(twinDashboardViewSource, /试运行/);
  assert.match(twinDashboardViewSource, /循环路径/);
  assert.match(twinDashboardViewSource, /确认保存/);
});

test("TwinDashboardView toggles panels with function keys instead of visible toggle buttons", () => {
  assert.match(twinDashboardViewSource, /F1: showBusinessPanels/);
  assert.match(twinDashboardViewSource, /F2: showModelControls/);
  assert.match(twinDashboardViewSource, /F3: showRouteRecorderPanel/);
  assert.match(twinDashboardViewSource, /window\.addEventListener\("keydown", handlePanelShortcut\)/);
  assert.match(twinDashboardViewSource, /v-show="showRouteRecorderPanel"/);
  assert.doesNotMatch(twinDashboardViewSource, /显示业务看板/);
  assert.doesNotMatch(twinDashboardViewSource, /显示模型参数/);
  assert.doesNotMatch(twinDashboardViewSource, /view-toggle-chip/);
});

test("TwinDashboardView defaults to only showing business panels", () => {
  assert.match(twinDashboardViewSource, /const showBusinessPanels = ref\(true\);/);
  assert.match(twinDashboardViewSource, /const showModelControls = ref\(false\);/);
  assert.match(twinDashboardViewSource, /const showRouteRecorderPanel = ref\(false\);/);
});

test("TwinDashboardView pauses device lookat while route recording is active", () => {
  assert.match(twinDashboardViewSource, /function pauseDeviceLookAt\(\)/);
  assert.match(twinDashboardViewSource, /if \(enabled\) \{\s+pauseDeviceLookAt\(\);/);
  assert.match(twinDashboardViewSource, /if \(isRecordingPath\.value\) \{\s+pauseDeviceLookAt\(\);/);
});

test("TwinDashboardView can test run recorded paths with optional loop mode", () => {
  assert.match(twinDashboardViewSource, /const isRecordedPathClosed = ref\(false\);/);
  assert.match(twinDashboardViewSource, /function runRecordedPathPreview\(\)/);
  assert.match(twinDashboardViewSource, /instance\.pathMotion = createDevicePathMotion\(createRecordedPathDraft\(\)\)/);
  assert.match(twinDashboardViewSource, /closed: isRecordedPathClosed\.value/);
});
