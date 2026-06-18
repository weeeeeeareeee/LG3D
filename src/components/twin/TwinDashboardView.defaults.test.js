import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const twinDashboardViewSource = readFileSync(
  new URL("./TwinDashboardView.vue", import.meta.url),
  "utf8",
);

test("TwinDashboardView gives outside buildings distinct prison zone labels", () => {
  assert.match(twinDashboardViewSource, /label: "一监区"/);
  assert.match(twinDashboardViewSource, /label: "八监区"/);
  assert.doesNotMatch(twinDashboardViewSource, /label: "监区"/);
  assert.doesNotMatch(twinDashboardViewSource, /展览馆/);
});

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

test("TwinDashboardView keeps the selected device HUD visible while recording actions", () => {
  assert.match(twinDashboardViewSource, /:show-device-hud="true"/);
  assert.doesNotMatch(twinDashboardViewSource, /:show-device-hud="!isRecordingPath"/);
});

test("TwinDashboardView syncs the HUD progress bar with route completion", () => {
  assert.match(twinDashboardViewSource, /setDeviceRouteProgress/);
  assert.match(twinDashboardViewSource, /function syncDeviceRouteProgress\(instance\)/);
  assert.match(twinDashboardViewSource, /setDeviceRouteProgress\(instance\.deviceId, instance\.progress \* 100\);/);
  assert.match(twinDashboardViewSource, /if \(device\?\.actionPaused\) \{\s+setDeviceAnimationPaused\(instance, true\);\s+syncDeviceRouteProgress\(instance\);\s+return;\s+\}/);
  assert.match(twinDashboardViewSource, /if \(isRoutePauseActionActive\(instance\)\) \{\s+setDeviceAnimationPaused\(instance, true\);\s+updateActiveRouteAction\(instance, deltaSeconds\);\s+syncDeviceRouteProgress\(instance\);\s+return;\s+\}/);
  assert.match(twinDashboardViewSource, /instance\.model\.lookAt\(sample\.position\.clone\(\)\.add\(sample\.tangent\)\);\s+syncDeviceRouteProgress\(instance\);/);
});

test("TwinDashboardView can test run recorded paths with optional loop mode", () => {
  assert.match(twinDashboardViewSource, /const isRecordedPathClosed = ref\(false\);/);
  assert.match(twinDashboardViewSource, /function runRecordedPathPreview\(\)/);
  assert.match(twinDashboardViewSource, /instance\.pathMotion = createDevicePathMotion\(createRecordedPathDraft\(\)\)/);
  assert.match(twinDashboardViewSource, /closed: isRecordedPathClosed\.value/);
});

test("TwinDashboardView resets robot animation to its standing pose while paused", () => {
  assert.match(twinDashboardViewSource, /function captureDeviceStandingPose\(model\)/);
  assert.match(twinDashboardViewSource, /standingPose: captureDeviceStandingPose\(model\)/);
  assert.match(twinDashboardViewSource, /function applyDeviceStandingPose\(instance\)/);
  assert.match(twinDashboardViewSource, /function setDeviceAnimationPaused\(instance, paused\)/);
  assert.match(twinDashboardViewSource, /function isRoutePauseActionActive\(instance\)/);
  assert.match(twinDashboardViewSource, /action\.paused = true;/);
  assert.match(twinDashboardViewSource, /action\.reset\(\);/);
  assert.match(twinDashboardViewSource, /instance\.animationMixer\.setTime\(0\);/);
  assert.match(twinDashboardViewSource, /applyDeviceStandingPose\(instance\);/);
  assert.match(twinDashboardViewSource, /action\.paused = false;/);
  assert.match(twinDashboardViewSource, /action\.play\(\);/);
  assert.match(twinDashboardViewSource, /setDeviceAnimationPaused\(instance, nextAction\.type === "pause"\);/);
  assert.match(twinDashboardViewSource, /if \(activeAction\.type === "pause"\) \{\s+setDeviceAnimationPaused\(instance, false\);\s+\}/);
  assert.match(twinDashboardViewSource, /if \(device\?\.actionPaused\) \{\s+setDeviceAnimationPaused\(instance, true\);\s+syncDeviceRouteProgress\(instance\);\s+return;\s+\}/);
  assert.match(twinDashboardViewSource, /if \(isRoutePauseActionActive\(instance\)\) \{\s+setDeviceAnimationPaused\(instance, true\);\s+updateActiveRouteAction\(instance, deltaSeconds\);\s+syncDeviceRouteProgress\(instance\);\s+return;\s+\}/);
  assert.match(twinDashboardViewSource, /setDeviceAnimationPaused\(instance, false\);\s+instance\.animationMixer\?\.update\(deltaSeconds\);/);
});

test("TwinDashboardView records optional robot actions for looped routes", () => {
  assert.match(twinDashboardViewSource, /const isRecordedPathActionEnabled = ref\(false\);/);
  assert.match(twinDashboardViewSource, /const recordedPathActions = ref\(\[\]\);/);
  assert.match(twinDashboardViewSource, /const routeActionEditingPointIndex = ref\(null\);/);
  assert.match(twinDashboardViewSource, /动作选项/);
  assert.match(twinDashboardViewSource, /class="route-action-dialog"/);
  assert.match(twinDashboardViewSource, /@pointerdown\.stop/);
  assert.match(twinDashboardViewSource, /@click\.stop/);
  assert.match(twinDashboardViewSource, /openRouteActionDialogForPoint\(recordedPathPoints\.value\.length - 1\)/);
  assert.match(twinDashboardViewSource, /function addRecordedPathAction\(\)/);
  assert.match(twinDashboardViewSource, /function serializeActivePointRouteActions\(\)/);
  assert.match(twinDashboardViewSource, /function copyActivePointRouteActionsJson\(\)/);
  assert.match(twinDashboardViewSource, /function pasteActivePointRouteActionsJson\(\)/);
  assert.match(twinDashboardViewSource, /复制为 JSON/);
  assert.match(twinDashboardViewSource, /粘贴 JSON/);
  assert.match(twinDashboardViewSource, /function queueReachedRouteActions\(instance, previousProgress, nextProgress\)/);
  assert.match(twinDashboardViewSource, /function startNextRouteAction\(instance, options = \{\}\)/);
  assert.match(twinDashboardViewSource, /if \(options\.alignToPath !== false\) \{/);
  assert.match(twinDashboardViewSource, /const sample = instance\.pathMotion\.sample\(nextAction\.progress\);/);
  assert.match(twinDashboardViewSource, /instance\.model\.lookAt\(sample\.position\.clone\(\)\.add\(sample\.tangent\)\);/);
  assert.match(twinDashboardViewSource, /const nextQueuedAction = instance\.routeActionState\.queue\[0\] \?\? null;/);
  assert.match(twinDashboardViewSource, /alignToPath: nextQueuedAction\?\.progress !== activeAction\.progress,/);
  assert.match(twinDashboardViewSource, /startRotationY: instance\.model\.rotation\.y/);
  assert.match(twinDashboardViewSource, /const targetRotation = THREE\.MathUtils\.degToRad\(activeAction\.angle\);/);
  assert.match(twinDashboardViewSource, /instance\.model\.rotation\.y = activeAction\.startRotationY \+ \(targetRotation \* progress\);/);
  assert.doesNotMatch(twinDashboardViewSource, /DEVICE_HEADING_OFFSETS/);
  assert.doesNotMatch(twinDashboardViewSource, /resolveDeviceHeadingOffset/);
  assert.doesNotMatch(twinDashboardViewSource, /resolveDeviceModelHeadingRotation/);
  assert.doesNotMatch(twinDashboardViewSource, /baseRotationY/);
  assert.match(twinDashboardViewSource, /function updateActiveRouteAction\(instance, deltaSeconds\)/);
  assert.match(twinDashboardViewSource, /type: "turn"/);
  assert.match(twinDashboardViewSource, /type: "pause"/);
  assert.match(twinDashboardViewSource, /actions: isRecordedPathActionEnabled\.value \? recordedPathActions\.value : \[\]/);
});

test("TwinDashboardView can edit the selected robot route and per-point actions", () => {
  assert.match(twinDashboardViewSource, /const showRouteEditorDialog = ref\(false\);/);
  assert.match(twinDashboardViewSource, /const routeEditorPointIndex = ref\(0\);/);
  assert.match(twinDashboardViewSource, /编辑路线动作/);
  assert.match(twinDashboardViewSource, /function openRouteEditorDialog\(\)/);
  assert.match(twinDashboardViewSource, /function updateRecordedPathPointCoordinate\(pointIndex, coordinateIndex, value\)/);
  assert.match(twinDashboardViewSource, /function selectRouteEditorPoint\(pointIndex\)/);
  assert.match(twinDashboardViewSource, /function removeRecordedPathPoint\(pointIndex\)/);
  assert.match(twinDashboardViewSource, /function addRouteEditorPointAction\(type = "turn"\)/);
  assert.match(twinDashboardViewSource, /function updateRouteEditorPointActionType\(actionIndex, type\)/);
  assert.match(twinDashboardViewSource, /function updateRouteEditorPointActionValue\(actionIndex, value\)/);
  assert.match(twinDashboardViewSource, /function removeRouteEditorPointAction\(actionIndex\)/);
  assert.match(twinDashboardViewSource, /function saveEditedRoute\(\)/);
  assert.match(twinDashboardViewSource, /route-editor-dialog__points/);
  assert.match(twinDashboardViewSource, /route-editor-dialog__detail/);
  assert.match(twinDashboardViewSource, /route-editor-dialog__point-option/);
  assert.match(twinDashboardViewSource, /route-editor-dialog__action-list/);
  assert.match(twinDashboardViewSource, /route-editor-dialog__action-head/);
  assert.match(twinDashboardViewSource, /新增转向/);
  assert.match(twinDashboardViewSource, /新增暂停/);
  assert.match(twinDashboardViewSource, /@change="updateRouteEditorPointActionType\(index, \$event\.target\.value\)"/);
  assert.match(twinDashboardViewSource, /@input="updateRouteEditorPointActionValue\(index, \$event\.target\.value\)"/);
  assert.match(twinDashboardViewSource, /@click="removeRouteEditorPointAction\(index\)"/);
  assert.match(twinDashboardViewSource, /class="route-editor-dialog"/);
});

test("TwinDashboardView exposes separate outside and prison room device multipliers", () => {
  assert.match(twinDashboardViewSource, /const outsideRobotScaleMultiplier = ref\(7\.5\);/);
  assert.match(twinDashboardViewSource, /const outsideDogScaleMultiplier = ref\(2\.9\);/);
  assert.match(twinDashboardViewSource, /const outsideUavScaleMultiplier = ref\(2\.9\);/);
  assert.match(twinDashboardViewSource, /const insideRobotScaleMultiplier = ref\(3\.5\);/);
  assert.match(twinDashboardViewSource, /外景机器人倍率/);
  assert.match(twinDashboardViewSource, /外景机器狗倍率/);
  assert.match(twinDashboardViewSource, /外景无人机倍率/);
  assert.match(twinDashboardViewSource, /监室机器人倍率/);
  assert.match(twinDashboardViewSource, /min="0\.2"[\s\S]*max="10"[\s\S]*step="0\.05"/);
  assert.match(twinDashboardViewSource, /function resolveDeviceScaleMultiplier\(deviceType, deviceSceneMode = "outside"\)/);
  assert.match(twinDashboardViewSource, /function resolveDeviceDisplayScale\(baseScale, deviceType, deviceSceneMode = "outside"\)/);
  assert.match(twinDashboardViewSource, /baseScale: entry\.scale/);
  assert.match(twinDashboardViewSource, /deviceType: entry\.type/);
  assert.match(twinDashboardViewSource, /sceneMode: "outside"/);
  assert.match(twinDashboardViewSource, /sceneMode: "inside"/);
  assert.match(twinDashboardViewSource, /insideRobotScaleMultiplier\.value/);
  assert.match(twinDashboardViewSource, /outsideRobotScaleMultiplier\.value/);
  assert.match(twinDashboardViewSource, /outsideDogScaleMultiplier\.value/);
  assert.match(twinDashboardViewSource, /outsideUavScaleMultiplier\.value/);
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
  assert.match(
    twinDashboardViewSource,
    /const defaultCameraPos = ref\(readStoredVector\("cameraPos", \[-126\.32, 87\.5, 185\.16\]\)\);/,
  );
  assert.match(
    twinDashboardViewSource,
    /const defaultCameraTarget = ref\(readStoredVector\("cameraTarget", \[-41\.16, 20\.05, 96\.96\]\)\);/,
  );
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
  assert.match(twinDashboardViewSource, /const targetModels = sceneMode\.value === "inside"/);
  assert.match(twinDashboardViewSource, /raycaster\.intersectObjects\(targetModels, true\)/);
  assert.match(twinDashboardViewSource, /function toggleDeviceSelection\(deviceId\)/);
  assert.match(twinDashboardViewSource, /clearSelectedDevice\(\)/);
  assert.match(twinDashboardViewSource, /selectDevice\(deviceId\)/);
  assert.match(twinDashboardViewSource, /if \(!isRecordingPath\.value\) \{/);
});

test("TwinDashboardView keeps outside 3D device instances scoped to outside devices", () => {
  assert.match(twinDashboardViewSource, /const outsideOnlineDevices = computed\(\(\) => \(/);
  assert.match(twinDashboardViewSource, /\(device\.sceneMode \?\? "outside"\) === "outside"/);
  assert.match(twinDashboardViewSource, /const deviceSceneEntries = computed\(\(\) => buildDeviceSceneEntries\(outsideOnlineDevices\.value\)\);/);
});

test("TwinDashboardView shows a hand cursor over clickable scene objects", () => {
  assert.match(twinDashboardViewSource, /function setSceneCursor\(cursor\)/);
  assert.match(twinDashboardViewSource, /renderer\.domElement\.style\.cursor = cursor/);
  assert.match(twinDashboardViewSource, /const deviceId = findDeviceIdFromEvent\(event\)/);
  assert.match(twinDashboardViewSource, /updateSceneCursor\(deviceId \|\| buildingId \? "pointer" : ""\)/);
  assert.match(twinDashboardViewSource, /updateSceneCursor\("crosshair"\)/);
});

test("TwinDashboardView shows a hand cursor over the prison room device", () => {
  assert.match(twinDashboardViewSource, /if \(sceneMode\.value === "inside"\) \{\s+hoveredBuildingId\.value = null;\s+clearHoveredOutlineObjects\(\);\s+const deviceId = findDeviceIdFromEvent\(event\);\s+updateSceneCursor\(deviceId \? "pointer" : ""\);\s+return;\s+\}/);
});

test("TwinDashboardView can switch between outside and prisonhouse inside scenes", () => {
  assert.match(twinDashboardViewSource, /const sceneMode = ref\("outside"\);/);
  assert.match(twinDashboardViewSource, /const INSIDE_PRISONHOUSE_URL = "\/glb\/inside\/prisonhouse\.glb";/);
  assert.match(twinDashboardViewSource, /const insideSceneGroup = new THREE\.Group\(\);/);
  assert.match(twinDashboardViewSource, /let insideSceneModel = null;/);
  assert.match(twinDashboardViewSource, /function ensureInsideSceneLoaded\(\)/);
});

test("TwinDashboardView loads an animated robot in the prison room scene", () => {
  assert.match(twinDashboardViewSource, /const INSIDE_ROBOT_DEVICE_ID = "device-inside-robot";/);
  assert.match(twinDashboardViewSource, /const INSIDE_ROBOT_URL = "\/glb\/device\/robot-walk\.glb";/);
  assert.match(twinDashboardViewSource, /const INSIDE_ROBOT_DEF = Object\.freeze\(\{/);
  assert.match(twinDashboardViewSource, /let insideRobotSceneInstance = null;/);
  assert.match(twinDashboardViewSource, /function ensureInsideRobotLoaded\(\)/);
  assert.match(twinDashboardViewSource, /loadModel\(\s*INSIDE_ROBOT_URL/);
  assert.match(twinDashboardViewSource, /model\.userData\.deviceId = INSIDE_ROBOT_DEVICE_ID;/);
  assert.match(twinDashboardViewSource, /model\.userData\.insideSceneRobot = true;/);
  assert.match(twinDashboardViewSource, /insideRobotSceneInstance = createSceneDeviceInstance\(\{/);
  assert.match(twinDashboardViewSource, /routeParent: insideSceneGroup/);
  assert.match(twinDashboardViewSource, /syncInsideRobotOnlineState\(\);/);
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
  assert.match(twinDashboardViewSource, /@device-locate="handleHudDeviceLocate"/);
  assert.match(twinDashboardViewSource, /async function handleHudSceneChange\(targetMode\)/);
  assert.match(
    twinDashboardViewSource,
    /async function enterInsideScene\(buildingId\) \{\s+if \(sceneMode\.value === "inside" \|\| isSceneTransitionActive\.value\)/,
  );
  assert.match(twinDashboardViewSource, /if \(targetMode === "inside"\) \{\s+await enterInsideScene\(null\);/);
  assert.match(twinDashboardViewSource, /if \(targetMode === "outside"\) \{\s+await returnToOutsideScene\(\);/);
});

test("TwinDashboardView switches scene before selecting a HUD-located device", () => {
  assert.match(twinDashboardViewSource, /function resolveDeviceSceneMode\(device\) \{\s+return device\?\.sceneMode \?\? "outside";\s+\}/);
  assert.match(twinDashboardViewSource, /async function handleHudDeviceLocate\(deviceId\)/);
  assert.match(twinDashboardViewSource, /const device = onlineDevices\.value\.find\(\(item\) => item\.id === deviceId\);/);
  assert.match(twinDashboardViewSource, /const targetMode = resolveDeviceSceneMode\(device\);/);
  assert.match(twinDashboardViewSource, /if \(targetMode === "inside" && sceneMode\.value !== "inside"\) \{\s+await enterInsideScene\(null\);/);
  assert.match(twinDashboardViewSource, /else if \(targetMode === "outside" && sceneMode\.value !== "outside"\) \{\s+await returnToOutsideScene\(\);/);
  assert.match(twinDashboardViewSource, /if \(!isSceneTransitionActive\.value && sceneMode\.value === targetMode\) \{\s+selectDevice\(device\.id\);/);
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
  assert.match(twinDashboardViewSource, /if \(sceneMode\.value === "inside"\) \{\s+hoveredBuildingId\.value = null;\s+clearHoveredOutlineObjects\(\);\s+const deviceId = findDeviceIdFromEvent\(event\);\s+updateSceneCursor\(deviceId \? "pointer" : ""\);\s+return;\s+\}/);
  assert.match(twinDashboardViewSource, /if \(sceneMode\.value === "inside"\) \{\s+return;\s+\}/);
  assert.match(twinDashboardViewSource, /outsideSceneGroup\.visible = isOutside;/);
  assert.match(twinDashboardViewSource, /deviceSceneGroup\.visible = isOutside;/);
  assert.match(twinDashboardViewSource, /insideSceneGroup\.visible = !isOutside;/);
  assert.match(twinDashboardViewSource, /watch\(sceneMode, \(\) => \{\s+syncSceneVisibility\(\);\s+clearSelectedDevice\(\);\s+\}\);/);
});

test("TwinDashboardView can record and preview routes for the prison room robot", () => {
  assert.match(twinDashboardViewSource, /function getSelectedSceneDeviceInstance\(\)/);
  assert.match(twinDashboardViewSource, /const instance = getSelectedSceneDeviceInstance\(\);/);
  assert.match(twinDashboardViewSource, /instance\.pathMotion = createDevicePathMotion\(createRecordedPathDraft\(\)\);/);
  assert.match(twinDashboardViewSource, /instance\.pathMotion = createDevicePathMotion\(nextPath\);/);
  assert.match(twinDashboardViewSource, /clearDeviceRoute\(instance\);/);
  assert.match(twinDashboardViewSource, /const hitPoint = hit\?\.point \?\? raycaster\.ray\.intersectPlane\(/);
});

test("TwinDashboardView projects the prison room robot model into the selected device HUD", () => {
  assert.match(twinDashboardViewSource, /function getSceneDeviceInstance\(deviceId\)/);
  assert.match(twinDashboardViewSource, /function resolveSelectedDeviceHudModel\(\)/);
  assert.match(twinDashboardViewSource, /return getSelectedSceneDeviceInstance\(\)\?\.model \?\? null;/);
  assert.match(twinDashboardViewSource, /const selectedModel = resolveSelectedDeviceHudModel\(\);/);
  assert.match(twinDashboardViewSource, /const bounds = new THREE\.Box3\(\)\.setFromObject\(selectedModel\);/);
  assert.match(
    twinDashboardViewSource,
    /if \(selectedDeviceId\.value === INSIDE_ROBOT_DEVICE_ID\) \{\s+deviceFocusTarget\.active = false;\s+deviceFocusTarget\.trackingDeviceId = null;\s+return;\s+\}/,
  );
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
