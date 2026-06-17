import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const twinDashboardViewSource = readFileSync(
  new URL("./TwinDashboardView.vue", import.meta.url),
  "utf8",
);

test("TwinDashboardView uses OutlinePass hover defaults instead of shell bloom defaults", () => {
  assert.match(twinDashboardViewSource, /import \{ OutlinePass \} from "three\/addons\/postprocessing\/OutlinePass\.js";/);
  assert.match(twinDashboardViewSource, /const outlineVisibleEdgeColor = ref\("#4d57fd"\);/);
  assert.match(twinDashboardViewSource, /const outlineHiddenEdgeColor = ref\("#8a90f3"\);/);
  assert.match(twinDashboardViewSource, /const outlineEdgeGlow = ref\(2\);/);
  assert.match(twinDashboardViewSource, /const outlineEdgeThickness = ref\(1\);/);
  assert.match(twinDashboardViewSource, /const outlineEdgeStrength = ref\(4\);/);
  assert.match(twinDashboardViewSource, /const outlinePulsePeriod = ref\(100\);/);
  assert.doesNotMatch(twinDashboardViewSource, /hoverShellOffsetRatio/);
  assert.doesNotMatch(twinDashboardViewSource, /UnrealBloomPass/);
});

test("TwinDashboardView renders through EffectComposer and clears outline hover on pointer leave", () => {
  assert.match(twinDashboardViewSource, /effectComposer\.render\(\)/);
  assert.match(twinDashboardViewSource, /outlinePass\.selectedObjects = \[\]/);
  assert.doesNotMatch(twinDashboardViewSource, /renderSceneWithHoverBloom/);
});

test("TwinDashboardView keeps a final OutputPass so environment lighting remains tone-mapped", () => {
  assert.match(twinDashboardViewSource, /import \{ OutputPass \} from "three\/addons\/postprocessing\/OutputPass\.js";/);
  assert.match(twinDashboardViewSource, /effectComposer\.addPass\(new OutputPass\(\)\);/);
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
  assert.match(twinDashboardViewSource, /F4: showCameraSnapshotPanel/);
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
  assert.match(twinDashboardViewSource, /const showCameraSnapshotPanel = ref\(false\);/);
});

test("TwinDashboardView pauses device lookat while route recording is active", () => {
  assert.match(twinDashboardViewSource, /function pauseDeviceLookAt\(\)/);
  assert.match(twinDashboardViewSource, /if \(enabled\) \{\s+pauseDeviceLookAt\(\);/);
  assert.match(twinDashboardViewSource, /if \(isRecordingPath\.value\) \{\s+pauseDeviceLookAt\(\);/);
});

test("TwinDashboardView hides the selected device HUD while route recording", () => {
  assert.match(twinDashboardViewSource, /:show-device-hud="!isRecordingPath"/);
});

test("TwinDashboardView can test run recorded paths with optional loop mode", () => {
  assert.match(twinDashboardViewSource, /const isRecordedPathClosed = ref\(false\);/);
  assert.match(twinDashboardViewSource, /function runRecordedPathPreview\(\)/);
  assert.match(twinDashboardViewSource, /instance\.pathMotion = createDevicePathMotion\(createRecordedPathDraft\(\)\)/);
  assert.match(twinDashboardViewSource, /closed: isRecordedPathClosed\.value/);
});

test("TwinDashboardView exposes separate multipliers for each device model type", () => {
  assert.match(twinDashboardViewSource, /const robotScaleMultiplier = ref\(1\);/);
  assert.match(twinDashboardViewSource, /const dogScaleMultiplier = ref\(1\);/);
  assert.match(twinDashboardViewSource, /const uavScaleMultiplier = ref\(1\);/);
  assert.match(twinDashboardViewSource, /机器人倍率/);
  assert.match(twinDashboardViewSource, /机器狗倍率/);
  assert.match(twinDashboardViewSource, /无人机倍率/);
  assert.match(twinDashboardViewSource, /min="0\.2"[\s\S]*max="10"[\s\S]*step="0\.05"/);
  assert.match(twinDashboardViewSource, /function resolveDeviceScaleMultiplier\(deviceType\)/);
  assert.match(twinDashboardViewSource, /function resolveDeviceDisplayScale\(baseScale, deviceType\)/);
  assert.match(twinDashboardViewSource, /baseScale: entry\.scale/);
  assert.match(twinDashboardViewSource, /deviceType: entry\.type/);
  assert.match(twinDashboardViewSource, /watch\(\[robotScaleMultiplier, dogScaleMultiplier, uavScaleMultiplier\]/);
  assert.match(twinDashboardViewSource, /deviceType === "robot"/);
  assert.match(twinDashboardViewSource, /deviceType === "dog"/);
  assert.match(twinDashboardViewSource, /deviceType === "uav"/);
});

test("TwinDashboardView uses yun hdr as the environment texture", () => {
  assert.match(twinDashboardViewSource, /environmentPreloadStore\.preload\("\/yun\.hdr"\)/);
  assert.doesNotMatch(twinDashboardViewSource, /daytime\.exr/);
});

test("TwinDashboardView allows the model control panel to scroll", () => {
  assert.match(twinDashboardViewSource, /max-height: calc\(100vh - 40px\);/);
  assert.match(twinDashboardViewSource, /overflow-y: auto;/);
});

test("TwinDashboardView organizes model controls with tabs and YAML persistence actions", () => {
  assert.match(twinDashboardViewSource, /CONTROL_PANEL_TABS/);
  assert.match(twinDashboardViewSource, /const activeControlPanelTab = ref\(CONTROL_PANEL_TABS\[0\]\.id\);/);
  assert.match(twinDashboardViewSource, /class="control-tabs"/);
  assert.match(twinDashboardViewSource, /v-for="tab in CONTROL_PANEL_TABS"/);
  assert.match(twinDashboardViewSource, /activeControlPanelTab === 'camera'/);
  assert.match(twinDashboardViewSource, /activeControlPanelTab === 'device'/);
  assert.match(twinDashboardViewSource, /activeControlPanelTab === 'material'/);
  assert.match(twinDashboardViewSource, /activeControlPanelTab === 'transition'/);
  assert.match(twinDashboardViewSource, /activeControlPanelTab === 'outline'/);
  assert.match(twinDashboardViewSource, /loadControlPanelSettings/);
  assert.match(twinDashboardViewSource, /\/config\/control-panel-settings\.yaml/);
  assert.match(twinDashboardViewSource, /\/api\/control-panel-settings/);
  assert.match(twinDashboardViewSource, /saveControlPanelCategory\(activeControlPanelTab\)/);
  assert.match(twinDashboardViewSource, /resetControlPanelCategory\(activeControlPanelTab\)/);
  assert.match(twinDashboardViewSource, /保存\{\{ activeControlPanelTabLabel \}\}/);
  assert.match(twinDashboardViewSource, /重置\{\{ activeControlPanelTabLabel \}\}/);
});

test("TwinDashboardView keeps camera tab fields in sync with the active camera", () => {
  assert.match(twinDashboardViewSource, /function updateCameraVector\(kind, index, value\)/);
  assert.match(twinDashboardViewSource, /camera\.position\.setComponent\(index, nextValue\)/);
  assert.match(twinDashboardViewSource, /controls\.target\.setComponent\(index, nextValue\)/);
  assert.match(twinDashboardViewSource, /position: camera \? camera\.position\.toArray\(\) : \[\.\.\.currentCameraPos\.value\]/);
  assert.match(twinDashboardViewSource, /target: controls \? controls\.target\.toArray\(\) : \[\.\.\.currentCameraTarget\.value\]/);
  assert.match(twinDashboardViewSource, /:value="currentCameraPos\[0\]"/);
  assert.match(twinDashboardViewSource, /@input="updateCameraVector\('position', 0, \$event\.target\.value\)"/);
  assert.match(twinDashboardViewSource, /:value="currentCameraTarget\[0\]"/);
  assert.match(twinDashboardViewSource, /@input="updateCameraVector\('target', 0, \$event\.target\.value\)"/);
  assert.doesNotMatch(twinDashboardViewSource, /:value="defaultCameraPos\[0\]"/);
  assert.doesNotMatch(twinDashboardViewSource, /:value="defaultCameraTarget\[0\]"/);
});

test("TwinDashboardView lets clicking a scene device mirror the device list selection", () => {
  assert.match(twinDashboardViewSource, /ref="appShell"/);
  assert.match(twinDashboardViewSource, /appShell\.value\?\.addEventListener\("pointerdown", handleScenePointerDown, pathRecordingPointerOptions\)/);
  assert.match(twinDashboardViewSource, /appShell\.value\?\.removeEventListener\("pointerdown", handleScenePointerDown, pathRecordingPointerOptions\)/);
  assert.match(twinDashboardViewSource, /function shouldIgnoreScenePointerEvent\(event\)/);
  assert.match(twinDashboardViewSource, /\.hud-panel/);
  assert.doesNotMatch(twinDashboardViewSource, /\.robot-card/);
  assert.match(twinDashboardViewSource, /\.route-recorder-panel/);
  assert.match(twinDashboardViewSource, /\.control-panel/);
  assert.match(twinDashboardViewSource, /function findDeviceIdFromEvent\(event\)/);
  assert.match(twinDashboardViewSource, /raycaster\.intersectObjects\(\s*\[\.\.\.deviceSceneInstances\.values\(\)\]\.map\(\(instance\) => instance\.model\),\s*true,\s*\)/);
  assert.match(twinDashboardViewSource, /function toggleDeviceSelection\(deviceId\)/);
  assert.match(twinDashboardViewSource, /clearSelectedDevice\(\)/);
  assert.match(twinDashboardViewSource, /selectDevice\(deviceId\)/);
  assert.match(twinDashboardViewSource, /if \(!isRecordingPath\.value\) \{/);
});

test("TwinDashboardView shows a hand cursor over clickable scene objects", () => {
  assert.match(twinDashboardViewSource, /function setSceneCursor\(cursor\)/);
  assert.match(twinDashboardViewSource, /renderer\.domElement\.style\.cursor = cursor/);
  assert.match(twinDashboardViewSource, /const deviceId = findDeviceIdFromEvent\(event\)/);
  assert.match(twinDashboardViewSource, /updateSceneCursor\(deviceId \|\| buildingId \? "pointer" : ""\)/);
  assert.match(twinDashboardViewSource, /updateSceneCursor\("crosshair"\)/);
});

test("TwinDashboardView can switch between outside and prisonhouse inside scenes", () => {
  assert.match(twinDashboardViewSource, /const sceneMode = ref\("outside"\);/);
  assert.match(twinDashboardViewSource, /const INSIDE_PRISONHOUSE_URL = "\/glb\/inside\/prisonhouse\.glb";/);
  assert.match(twinDashboardViewSource, /const insideSceneGroup = new THREE\.Group\(\);/);
  assert.match(twinDashboardViewSource, /let insideSceneModel = null;/);
  assert.match(twinDashboardViewSource, /function ensureInsideSceneLoaded\(\)/);
});

test("TwinDashboardView enters the prisonhouse scene from building clicks and exposes a return action", () => {
  assert.match(twinDashboardViewSource, /async function enterInsideScene\(buildingId\)/);
  assert.match(twinDashboardViewSource, /function returnToOutsideScene\(\)/);
  assert.match(twinDashboardViewSource, /loadModel\(INSIDE_PRISONHOUSE_URL/);
  assert.match(twinDashboardViewSource, /const buildingId = findBuildingIdFromEvent\(event\);/);
  assert.match(twinDashboardViewSource, /await enterInsideScene\(buildingId\);/);
  assert.match(twinDashboardViewSource, /返回园区/);
  assert.match(twinDashboardViewSource, /@click="returnToOutsideScene"/);
});

test("TwinDashboardView switches outside and prison room from the HUD scene selector", () => {
  assert.match(twinDashboardViewSource, /:scene-mode="sceneMode"/);
  assert.match(twinDashboardViewSource, /:scene-transitioning="isSceneTransitionActive"/);
  assert.match(twinDashboardViewSource, /@scene-change="handleHudSceneChange"/);
  assert.match(twinDashboardViewSource, /async function handleHudSceneChange\(targetMode\)/);
  assert.match(
    twinDashboardViewSource,
    /async function enterInsideScene\(buildingId\) \{\s+if \(sceneMode\.value === "inside" \|\| isSceneTransitionActive\.value\)/,
  );
  assert.match(twinDashboardViewSource, /if \(targetMode === "inside"\) \{\s+await enterInsideScene\(null\);/);
  assert.match(twinDashboardViewSource, /if \(targetMode === "outside"\) \{\s+await returnToOutsideScene\(\);/);
});

test("TwinDashboardView transitions between outside and inside with consistent fixed camera frames", () => {
  assert.match(twinDashboardViewSource, /const INSIDE_SCENE_CAMERA_FRAME = Object\.freeze\(\{/);
  assert.match(twinDashboardViewSource, /position: Object\.freeze\(\[29\.32, 54\.41, 38\.59\]\)/);
  assert.match(twinDashboardViewSource, /target: Object\.freeze\(\[11\.52, 3\.96, 8\.1\]\)/);
  assert.match(twinDashboardViewSource, /fov: 45/);
  assert.match(twinDashboardViewSource, /near: 0\.1/);
  assert.match(twinDashboardViewSource, /far: 1000/);
  assert.match(twinDashboardViewSource, /function applyInsideSceneCameraProjection\(\)/);
  assert.match(twinDashboardViewSource, /if \(targetMode === "inside"\) \{\s+const insideFrame = resolveInsideSceneCameraFrame\(\);/);
  assert.match(twinDashboardViewSource, /if \(targetMode === "outside"\) \{\s+const outsideFrame = resolveOutsideSceneCameraFrame\(\);/);
  assert.match(twinDashboardViewSource, /const easedProgress = easeSceneTransitionProgress\(sceneTransitionProgress\.value\);/);
  assert.doesNotMatch(twinDashboardViewSource, /resolveBuildingTransitionTarget/);
  assert.doesNotMatch(twinDashboardViewSource, /hasMidFrame/);
  assert.doesNotMatch(twinDashboardViewSource, /midPosition/);
});

test("TwinDashboardView disables outdoor hover and selection while inside the prisonhouse scene", () => {
  assert.match(twinDashboardViewSource, /if \(sceneMode\.value !== "outside"\) return null;/);
  assert.match(twinDashboardViewSource, /if \(sceneMode\.value === "inside"\) \{\s+hoveredBuildingId\.value = null;\s+clearHoveredOutlineObjects\(\);\s+updateSceneCursor\(""\);\s+return;\s+\}/);
  assert.match(twinDashboardViewSource, /if \(sceneMode\.value === "inside" \|\| isSceneTransitionActive\.value\) \{\s+return;\s+\}/);
  assert.match(twinDashboardViewSource, /outsideSceneGroup\.visible = isOutside;/);
  assert.match(twinDashboardViewSource, /deviceSceneGroup\.visible = isOutside;/);
  assert.match(twinDashboardViewSource, /insideSceneGroup\.visible = !isOutside;/);
});

test("TwinDashboardView exposes configurable scene transition modes and parameters", () => {
  assert.match(twinDashboardViewSource, /const SCENE_TRANSITION_MODES = \["push-fade", "fade", "scan"\];/);
  assert.match(twinDashboardViewSource, /const sceneTransitionMode = ref\("push-fade"\);/);
  assert.match(twinDashboardViewSource, /const sceneTransitionDurationMs = ref\(/);
  assert.match(twinDashboardViewSource, /const sceneTransitionOverlayIntensity = ref\(/);
  assert.match(twinDashboardViewSource, /const sceneTransitionPushDistance = ref\(/);
  assert.match(twinDashboardViewSource, /const sceneTransitionScanWidth = ref\(/);
  assert.match(twinDashboardViewSource, /const isSceneTransitionActive = ref\(false\);/);
  assert.match(twinDashboardViewSource, /const sceneTransitionProgress = ref\(0\);/);
  assert.match(twinDashboardViewSource, /const sceneTransitionTargetMode = ref\(null\);/);
  assert.match(twinDashboardViewSource, /const sceneTransitionOverlayStyle = computed\(\(\) =>/);
});

test("TwinDashboardView routes entering and leaving scenes through one transition engine", () => {
  assert.match(twinDashboardViewSource, /async function runSceneTransition\(targetMode, options = \{\}\)/);
  assert.match(twinDashboardViewSource, /await runSceneTransition\("inside", \{ buildingId \}\);/);
  assert.match(twinDashboardViewSource, /await runSceneTransition\("outside"\);/);
  assert.match(twinDashboardViewSource, /if \(sceneTransitionProgress\.value >= 0\.5 && !sceneTransitionState\.switchApplied\)/);
  assert.match(twinDashboardViewSource, /sceneMode\.value = targetMode;/);
});

test("TwinDashboardView renders transition controls and an animated overlay", () => {
  assert.match(twinDashboardViewSource, /<h3>场景切换动画<\/h3>/);
  assert.match(twinDashboardViewSource, /v-model="sceneTransitionMode"/);
  assert.match(twinDashboardViewSource, /推进距离/);
  assert.match(twinDashboardViewSource, /扫描宽度/);
  assert.match(twinDashboardViewSource, /暗场强度/);
  assert.match(twinDashboardViewSource, /class="scene-transition-overlay"/);
  assert.match(twinDashboardViewSource, /:class="`scene-transition-overlay--\$\{sceneTransitionMode\}`"/);
  assert.match(twinDashboardViewSource, /:style="sceneTransitionOverlayStyle"/);
  assert.match(twinDashboardViewSource, /scene-transition-overlay--scan/);
});

test("TwinDashboardView exposes a read-only current camera snapshot panel", () => {
  assert.match(twinDashboardViewSource, /const currentCameraPos = ref\(\[0, 0, 0\]\);/);
  assert.match(twinDashboardViewSource, /const currentCameraTarget = ref\(\[0, 0, 0\]\);/);
  assert.match(twinDashboardViewSource, /function syncCurrentCameraSnapshot\(\)/);
  assert.match(twinDashboardViewSource, /当前相机参数/);
  assert.match(twinDashboardViewSource, /v-show="showCameraSnapshotPanel"/);
  assert.match(twinDashboardViewSource, /camera-snapshot-panel/);
  assert.match(twinDashboardViewSource, /当前位置/);
  assert.match(twinDashboardViewSource, /目标点/);
});
