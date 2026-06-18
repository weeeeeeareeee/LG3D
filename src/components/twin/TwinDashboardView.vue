<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutlinePass } from "three/addons/postprocessing/OutlinePass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
import {
  CSS2DObject,
  CSS2DRenderer,
} from "three/addons/renderers/CSS2DRenderer.js";
import DashboardHud from "../hud/DashboardHud.vue";
import {
  clearSelectedDevice,
  onlineDevices,
  selectDevice,
  selectedDevice,
  selectedDeviceId,
  saveSelectedDeviceScenePath,
  setDeviceRouteProgress,
  setSelectedDeviceFocusFrame,
  setSelectedDeviceScreenPosition,
} from "../hud/hudState.js";
import { environmentPreloadStore } from "../../loading/environmentPreloadStore.js";
import { gltfPreloadStore } from "../../loading/gltfPreloadStore.js";
import {
  collectOutlineMeshes,
  getLabelAnchorPosition,
  resolveInteractiveBuildingRoot,
} from "./buildingSceneUtils.js";
import { resolveDeviceCameraFocusTarget } from "./deviceCameraFocus.js";
import { resolveDeviceScreenFrame } from "./deviceHudProjection.js";
import { normalizeDeviceModelOrigin } from "./deviceModelPlacement.js";
import {
  advanceDevicePathProgress,
  createDevicePathMotion,
} from "./devicePathMotion.js";
import {
  appendRecordedPathPoint,
  clearRecordedPathPoints,
  finalizeRecordedPath,
  normalizeRecordedPathActions,
  resolveRecordedPathPreviewPoints,
  undoRecordedPathPoint,
} from "./devicePathRecording.js";
import { createDevicePathTube } from "./devicePathTube.js";
import { buildDeviceSceneEntries } from "./deviceSceneLayout.js";
import {
  CONTROL_PANEL_TABS,
  DEFAULT_CONTROL_PANEL_SETTINGS,
  cloneControlPanelSettings,
  getControlPanelTabLabel,
  mergeControlPanelSettings,
  parseControlPanelSettingsYaml,
} from "./controlPanelSettings.js";

defineEmits(["logout"]);

const appShell = ref(null);
const sceneRoot = ref(null);
const showBusinessPanels = ref(true);
const showModelControls = ref(false);
const showRouteRecorderPanel = ref(false);
const showCameraSnapshotPanel = ref(false);
const activeControlPanelTab = ref(CONTROL_PANEL_TABS[0].id);
const controlPanelSaveStatus = ref("");
const isSavingControlPanelSettings = ref(false);
const savedControlPanelSettings = ref(cloneControlPanelSettings());
const exposure = ref(1.0);

const wallColor = ref("#43a4fe");
const wallOpacity = ref(0.7);
const scanColor = ref("#00aaff");
const scanSpeed = ref(0.2);
const scanWidth = ref(0.02);
const scanInterval = ref(1.0);

const cameraFov = ref(45);
const cameraNear = ref(0.1);
const cameraFar = ref(1000);
const enableWall = false;
const INSIDE_PRISONHOUSE_URL = "/glb/inside/prisonhouse.glb";
const INSIDE_ROBOT_URL = "/glb/device/robot-walk.glb";
const INSIDE_ROBOT_DEVICE_ID = "device-inside-robot";
const INSIDE_ROBOT_DEF = Object.freeze({
  position: Object.freeze([11.8, 0.04, 7.4]),
  rotation: Object.freeze([0, -Math.PI * 0.18, 0]),
  scale: 0.6,
});
const INSIDE_SCENE_CAMERA_FRAME = Object.freeze({
  position: Object.freeze([29.32, 54.41, 38.59]),
  target: Object.freeze([11.52, 3.96, 8.1]),
  fov: 45,
  near: 0.1,
  far: 1000,
});
const SCENE_TRANSITION_MODES = ["push-fade", "fade", "scan"];
const VIEWPORT_RENDER_PROFILES = Object.freeze({
  compact: Object.freeze({ minWidth: 0, minHeight: 0, maxPixelRatio: 1.25 }),
  fullHd: Object.freeze({ minWidth: 1800, minHeight: 960, maxPixelRatio: 1.5 }),
  twoK: Object.freeze({ minWidth: 2400, minHeight: 1300, maxPixelRatio: 1.35 }),
});
const OUTSIDE_BASE_MODEL_URLS = [
  "/glb/outside/dimian.glb",
  "/glb/outside/waiwei.glb",
  "/glb/outside/langezi.glb",
];
const BUILDING_DEFS = [
  { id: "building-a", url: "/glb/outside/building-a.glb", label: "一监区", labelOffset: 6.5 },
  { id: "building-b", url: "/glb/outside/building-b.glb", label: "二监区", labelOffset: 6.5 },
  { id: "building-c", url: "/glb/outside/building-c.glb", label: "三监区", labelOffset: 6.5 },
  { id: "building-d", url: "/glb/outside/building-d.glb", label: "四监区", labelOffset: 6.5 },
  { id: "building-e", url: "/glb/outside/building-e.glb", label: "五监区", labelOffset: 6.5 },
  { id: "building-f", url: "/glb/outside/building-f.glb", label: "六监区", labelOffset: 6.5 },
  { id: "building-g", url: "/glb/outside/building-g.glb", label: "七监区", labelOffset: 6.5 },
  { id: "building-h", url: "/glb/outside/building-h.glb", label: "八监区", labelOffset: 6.5 },
];
const outlineVisibleEdgeColor = ref("#4d57fd");
const outlineHiddenEdgeColor = ref("#8a90f3");
const outlineEdgeGlow = ref(2);
const outlineEdgeThickness = ref(1);
const outlineEdgeStrength = ref(4);
const outlinePulsePeriod = ref(100);
const hoveredBuildingId = ref(null);
const sceneMode = ref("outside");
const sceneTransitionMode = ref("push-fade");
const sceneTransitionDurationMs = ref(1200);
const sceneTransitionOverlayIntensity = ref(0.72);
const sceneTransitionEasePower = ref(2.2);
const sceneTransitionPushDistance = ref(12);
const sceneTransitionPushHeight = ref(5);
const sceneTransitionScanWidth = ref(0.18);
const sceneTransitionScanSpeed = ref(1);
const isSceneTransitionActive = ref(false);
const sceneTransitionProgress = ref(0);
const sceneTransitionTargetMode = ref(null);

const defaultCameraPos = ref(readStoredVector("cameraPos", [-126.32, 87.5, 185.16]));
const defaultCameraTarget = ref(readStoredVector("cameraTarget", [-41.16, 20.05, 96.96]));
const currentCameraPos = ref([0, 0, 0]);
const currentCameraTarget = ref([0, 0, 0]);
const outsideRobotScaleMultiplier = ref(7.5);
const outsideDogScaleMultiplier = ref(2.9);
const outsideUavScaleMultiplier = ref(2.9);
const insideRobotScaleMultiplier = ref(3.5);
const isRecordingPath = ref(false);
const recordedPathPoints = ref([]);
const isRecordedPathClosed = ref(false);
const isRecordedPathActionEnabled = ref(false);
const showRouteActionDialog = ref(false);
const showRouteEditorDialog = ref(false);
const routeEditorPointIndex = ref(0);
const recordedPathActions = ref([]);
const routeActionEditingPointIndex = ref(null);
const routeActionJsonText = ref("");
const routeActionDraft = ref({
  type: "turn",
  pointIndex: 0,
  angle: 90,
  durationSeconds: 3,
});
const routeRecordMessage = ref("开启后点击场景地面打点");
const ROUTE_TURN_ACTION_SECONDS = 0.7;

const cameraNearLabel = computed(() => cameraNear.value.toFixed(1));
const outsideRobotScaleMultiplierLabel = computed(() => outsideRobotScaleMultiplier.value.toFixed(2));
const outsideDogScaleMultiplierLabel = computed(() => outsideDogScaleMultiplier.value.toFixed(2));
const outsideUavScaleMultiplierLabel = computed(() => outsideUavScaleMultiplier.value.toFixed(2));
const insideRobotScaleMultiplierLabel = computed(() => insideRobotScaleMultiplier.value.toFixed(2));
const exposureLabel = computed(() => exposure.value.toFixed(2));
const wallOpacityLabel = computed(() => wallOpacity.value.toFixed(1));
const scanSpeedLabel = computed(() => scanSpeed.value.toFixed(2));
const scanWidthLabel = computed(() => scanWidth.value.toFixed(2));
const scanIntervalLabel = computed(() => scanInterval.value.toFixed(1));
const outlineEdgeGlowLabel = computed(() => outlineEdgeGlow.value.toFixed(1));
const outlineEdgeThicknessLabel = computed(() => outlineEdgeThickness.value.toFixed(1));
const outlineEdgeStrengthLabel = computed(() => outlineEdgeStrength.value.toFixed(1));
const outlinePulsePeriodLabel = computed(() => outlinePulsePeriod.value.toFixed(0));
const sceneTransitionDurationLabel = computed(() => sceneTransitionDurationMs.value.toFixed(0));
const sceneTransitionOverlayIntensityLabel = computed(() => sceneTransitionOverlayIntensity.value.toFixed(2));
const sceneTransitionEasePowerLabel = computed(() => sceneTransitionEasePower.value.toFixed(1));
const sceneTransitionPushDistanceLabel = computed(() => sceneTransitionPushDistance.value.toFixed(1));
const sceneTransitionPushHeightLabel = computed(() => sceneTransitionPushHeight.value.toFixed(1));
const sceneTransitionScanWidthLabel = computed(() => sceneTransitionScanWidth.value.toFixed(2));
const sceneTransitionScanSpeedLabel = computed(() => sceneTransitionScanSpeed.value.toFixed(2));
const activeControlPanelTabLabel = computed(() => (
  getControlPanelTabLabel(activeControlPanelTab.value)
));
const recordedPathActionCount = computed(() => (
  normalizeRecordedPathActions(recordedPathActions.value).length
));
const activePointRecordedPathActions = computed(() => (
  recordedPathActions.value
    .map((action, index) => ({ action, index }))
    .filter(({ action }) => action.pointIndex === routeActionDraft.value.pointIndex)
));
const routeEditorPoint = computed(() => recordedPathPoints.value[routeEditorPointIndex.value] ?? null);
const routeEditorPointActions = computed(() => (
  recordedPathActions.value
    .map((action, index) => ({ action, index }))
    .filter(({ action }) => action.pointIndex === routeEditorPointIndex.value)
));
const sceneTransitionOverlayStyle = computed(() => {
  const progress = sceneTransitionProgress.value;
  const midpointFade = 1 - Math.abs(progress - 0.5) * 2;
  const opacity = isSceneTransitionActive.value
    ? midpointFade * sceneTransitionOverlayIntensity.value
    : 0;
  const scanPosition = (progress * (1 + sceneTransitionScanWidth.value * 2)) - sceneTransitionScanWidth.value;

  return {
    opacity: `${opacity}`,
    "--transition-progress": `${progress}`,
    "--transition-opacity": `${sceneTransitionOverlayIntensity.value}`,
    "--transition-scan-width": `${sceneTransitionScanWidth.value}`,
    "--transition-scan-speed": `${sceneTransitionScanSpeed.value}`,
    "--transition-scan-position": `${scanPosition * 100}%`,
  };
});

let renderer;
let labelRenderer;
let scene;
let camera;
let controls;
let animationFrame = 0;
let wallUniforms = null;
let effectComposer;
let outlinePass;
let effectFXAA;
const loader = new GLTFLoader();
const outsideSceneGroup = new THREE.Group();
const deviceSceneGroup = new THREE.Group();
const insideSceneGroup = new THREE.Group();
const interactiveBuildings = new Map();
const deviceSceneInstances = new Map();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let outsideModelsFinished = 0;
let outsideEdgeShadow = null;
let insideSceneModel = null;
let insideSceneLoadPromise = null;
let insideRobotLoadPromise = null;
let insideRobotSceneInstance = null;
let deviceSceneSyncToken = 0;
const deviceAnimationClock = new THREE.Clock();
const deviceFocusTarget = {
  target: new THREE.Vector3(),
  active: false,
  trackingDeviceId: null,
};
const pathRecordingPointerOptions = { capture: true };
const sceneTransitionState = {
  switchApplied: false,
  resolve: null,
  buildingId: null,
  startPosition: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endPosition: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
};
const sceneTransitionTempD = new THREE.Vector3();

function readStoredVector(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    const value = saved ? JSON.parse(saved) : fallback;
    return Array.isArray(value) && value.length === 3 ? value : fallback;
  } catch {
    return fallback;
  }
}

function updateCameraVector(kind, index, value) {
  const nextValue = Number.parseFloat(value);
  if (!Number.isFinite(nextValue)) return;

  if (kind === "position") {
    if (camera) {
      camera.position.setComponent(index, nextValue);
    } else {
      const next = [...currentCameraPos.value];
      next[index] = nextValue;
      currentCameraPos.value = next;
    }
  }

  if (kind === "target") {
    if (controls) {
      controls.target.setComponent(index, nextValue);
    } else {
      const next = [...currentCameraTarget.value];
      next[index] = nextValue;
      currentCameraTarget.value = next;
    }
  }

  controls?.update();
  syncCurrentCameraSnapshot();
}

function resetCamera() {
  if (!camera || !controls) return;
  camera.position.set(...defaultCameraPos.value);
  controls.target.set(...defaultCameraTarget.value);
  controls.update();
  syncCurrentCameraSnapshot();
}

function saveCameraView() {
  if (!camera || !controls) return;
  const position = camera.position.toArray();
  const target = controls.target.toArray();
  defaultCameraPos.value = position;
  defaultCameraTarget.value = target;
  localStorage.setItem("cameraPos", JSON.stringify(position));
  localStorage.setItem("cameraTarget", JSON.stringify(target));
  syncCurrentCameraSnapshot();
}

function snapshotControlPanelSettings() {
  return {
    camera: {
      position: camera ? camera.position.toArray() : [...currentCameraPos.value],
      target: controls ? controls.target.toArray() : [...currentCameraTarget.value],
      fov: cameraFov.value,
      near: cameraNear.value,
      far: cameraFar.value,
    },
    device: {
      outsideRobotScaleMultiplier: outsideRobotScaleMultiplier.value,
      outsideDogScaleMultiplier: outsideDogScaleMultiplier.value,
      outsideUavScaleMultiplier: outsideUavScaleMultiplier.value,
      insideRobotScaleMultiplier: insideRobotScaleMultiplier.value,
    },
    material: {
      wallColor: wallColor.value,
      wallOpacity: wallOpacity.value,
      scanColor: scanColor.value,
      scanSpeed: scanSpeed.value,
      scanWidth: scanWidth.value,
      scanInterval: scanInterval.value,
      exposure: exposure.value,
    },
    transition: {
      mode: sceneTransitionMode.value,
      durationMs: sceneTransitionDurationMs.value,
      overlayIntensity: sceneTransitionOverlayIntensity.value,
      easePower: sceneTransitionEasePower.value,
      pushDistance: sceneTransitionPushDistance.value,
      pushHeight: sceneTransitionPushHeight.value,
      scanWidth: sceneTransitionScanWidth.value,
      scanSpeed: sceneTransitionScanSpeed.value,
    },
    outline: {
      visibleEdgeColor: outlineVisibleEdgeColor.value,
      hiddenEdgeColor: outlineHiddenEdgeColor.value,
      edgeGlow: outlineEdgeGlow.value,
      edgeThickness: outlineEdgeThickness.value,
      edgeStrength: outlineEdgeStrength.value,
      pulsePeriod: outlinePulsePeriod.value,
    },
  };
}

function applyControlPanelCategory(category, values) {
  if (category === "camera") {
    defaultCameraPos.value = [...values.position];
    defaultCameraTarget.value = [...values.target];
    currentCameraPos.value = [...values.position];
    currentCameraTarget.value = [...values.target];
    cameraFov.value = values.fov;
    cameraNear.value = values.near;
    cameraFar.value = values.far;
    resetCamera();
    return;
  }

  if (category === "device") {
    outsideRobotScaleMultiplier.value = values.outsideRobotScaleMultiplier;
    outsideDogScaleMultiplier.value = values.outsideDogScaleMultiplier;
    outsideUavScaleMultiplier.value = values.outsideUavScaleMultiplier;
    insideRobotScaleMultiplier.value = values.insideRobotScaleMultiplier;
    applyDeviceScaleMultiplier();
    return;
  }

  if (category === "material") {
    wallColor.value = values.wallColor;
    wallOpacity.value = values.wallOpacity;
    scanColor.value = values.scanColor;
    scanSpeed.value = values.scanSpeed;
    scanWidth.value = values.scanWidth;
    scanInterval.value = values.scanInterval;
    exposure.value = values.exposure;
    return;
  }

  if (category === "transition") {
    sceneTransitionMode.value = values.mode;
    sceneTransitionDurationMs.value = values.durationMs;
    sceneTransitionOverlayIntensity.value = values.overlayIntensity;
    sceneTransitionEasePower.value = values.easePower;
    sceneTransitionPushDistance.value = values.pushDistance;
    sceneTransitionPushHeight.value = values.pushHeight;
    sceneTransitionScanWidth.value = values.scanWidth;
    sceneTransitionScanSpeed.value = values.scanSpeed;
    return;
  }

  if (category === "outline") {
    outlineVisibleEdgeColor.value = values.visibleEdgeColor;
    outlineHiddenEdgeColor.value = values.hiddenEdgeColor;
    outlineEdgeGlow.value = values.edgeGlow;
    outlineEdgeThickness.value = values.edgeThickness;
    outlineEdgeStrength.value = values.edgeStrength;
    outlinePulsePeriod.value = values.pulsePeriod;
  }
}

function applyControlPanelSettings(settings) {
  Object.keys(DEFAULT_CONTROL_PANEL_SETTINGS).forEach((category) => {
    applyControlPanelCategory(category, settings[category]);
  });
}

async function loadControlPanelSettings() {
  try {
    const response = await fetch("/config/control-panel-settings.yaml", {
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const settings = parseControlPanelSettingsYaml(await response.text());
    savedControlPanelSettings.value = settings;
    applyControlPanelSettings(settings);
    controlPanelSaveStatus.value = "已载入 YAML 参数";
  } catch (error) {
    console.warn("Failed to load control panel settings", error);
    controlPanelSaveStatus.value = "未能载入 YAML，已使用默认参数";
  }
}

async function saveControlPanelCategory(category) {
  isSavingControlPanelSettings.value = true;
  controlPanelSaveStatus.value = `正在保存${getControlPanelTabLabel(category)}参数...`;

  try {
    const snapshot = snapshotControlPanelSettings();
    const nextSettings = mergeControlPanelSettings(savedControlPanelSettings.value, {
      [category]: snapshot[category],
    });

    const response = await fetch("/api/control-panel-settings", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(nextSettings),
    });

    if (!response.ok) {
      throw new Error(await response.text());
    }

    savedControlPanelSettings.value = nextSettings;
    controlPanelSaveStatus.value = `${getControlPanelTabLabel(category)}参数已保存到 YAML`;
  } catch (error) {
    console.error("Failed to save control panel settings", error);
    controlPanelSaveStatus.value = `${getControlPanelTabLabel(category)}参数保存失败`;
  } finally {
    isSavingControlPanelSettings.value = false;
  }
}

function resetControlPanelCategory(category) {
  const defaults = cloneControlPanelSettings(DEFAULT_CONTROL_PANEL_SETTINGS);
  applyControlPanelCategory(category, defaults[category]);
  controlPanelSaveStatus.value = `${getControlPanelTabLabel(category)}参数已重置为默认值`;
}

function easeSceneTransitionProgress(value) {
  const clamped = THREE.MathUtils.clamp(value, 0, 1);
  const power = Math.max(sceneTransitionEasePower.value, 0.5);
  return clamped < 0.5
    ? 0.5 * Math.pow(clamped * 2, power)
    : 1 - (0.5 * Math.pow((1 - clamped) * 2, power));
}

function resolveOutsideSceneCameraFrame() {
  return {
    position: new THREE.Vector3(...defaultCameraPos.value),
    target: new THREE.Vector3(...defaultCameraTarget.value),
  };
}

function syncCurrentCameraSnapshot() {
  if (!camera || !controls) {
    return;
  }

  currentCameraPos.value = camera.position.toArray().map((value) => Number(value.toFixed(2)));
  currentCameraTarget.value = controls.target.toArray().map((value) => Number(value.toFixed(2)));
}

function handlePanelShortcut(event) {
  const panelShortcuts = {
    F1: showBusinessPanels,
    F2: showModelControls,
    F3: showRouteRecorderPanel,
    F4: showCameraSnapshotPanel,
  };
  const targetPanel = panelShortcuts[event.key];

  if (!targetPanel) return;

  event.preventDefault();
  targetPanel.value = !targetPanel.value;
}

function resolveViewportRenderProfile(width, height) {
  if (width >= VIEWPORT_RENDER_PROFILES.twoK.minWidth && height >= VIEWPORT_RENDER_PROFILES.twoK.minHeight) {
    return VIEWPORT_RENDER_PROFILES.twoK;
  }

  if (width >= VIEWPORT_RENDER_PROFILES.fullHd.minWidth && height >= VIEWPORT_RENDER_PROFILES.fullHd.minHeight) {
    return VIEWPORT_RENDER_PROFILES.fullHd;
  }

  return VIEWPORT_RENDER_PROFILES.compact;
}

function resolveRenderPixelRatio(width, height) {
  const profile = resolveViewportRenderProfile(width, height);
  const devicePixelRatio = window.devicePixelRatio || 1;

  return Math.min(devicePixelRatio, profile.maxPixelRatio);
}

function syncFxaaResolution(width, height, pixelRatio = resolveRenderPixelRatio(width, height)) {
  if (!effectFXAA) return;
  effectFXAA.uniforms.resolution.value.set(
    1 / (width * pixelRatio),
    1 / (height * pixelRatio),
  );
}

function syncRendererSize(width, height) {
  const pixelRatio = resolveRenderPixelRatio(width, height);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  effectComposer?.setPixelRatio?.(pixelRatio);
  effectComposer?.setSize(width, height);
  syncFxaaResolution(width, height, pixelRatio);
}

function initScene() {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(
    cameraFov.value,
    sceneRoot.value.clientWidth / sceneRoot.value.clientHeight,
    cameraNear.value,
    cameraFar.value,
  );
  camera.position.set(...defaultCameraPos.value);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  syncRendererSize(sceneRoot.value.clientWidth, sceneRoot.value.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure.value;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = "block";
  sceneRoot.value.appendChild(renderer.domElement);
  initLabelRenderer();
  initPostProcessing();

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...defaultCameraTarget.value);
  controls.update();
  syncCurrentCameraSnapshot();

  scene.add(outsideSceneGroup);
  scene.add(deviceSceneGroup);
  scene.add(insideSceneGroup);
  addPathRecordingGround();
  syncSceneVisibility();
  addLights();
  loadEnvironment();
  loadOutsideModels();
  syncDeviceSceneInstances(deviceSceneEntries.value);
  if (enableWall) {
    loadWall("/wall.glb");
  }

  window.addEventListener("resize", resizeScene);
  window.addEventListener("keydown", handlePanelShortcut);
  appShell.value?.addEventListener("pointerdown", handleScenePointerDown, pathRecordingPointerOptions);
  renderer.domElement.addEventListener("pointermove", handlePointerMove);
  renderer.domElement.addEventListener("pointerleave", handlePointerLeave);
  animate();
}

function initLabelRenderer() {
  labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(sceneRoot.value.clientWidth, sceneRoot.value.clientHeight);
  labelRenderer.domElement.className = "building-label-layer";
  labelRenderer.domElement.style.pointerEvents = "none";
  sceneRoot.value.appendChild(labelRenderer.domElement);
}

function initPostProcessing() {
  const width = sceneRoot.value.clientWidth;
  const height = sceneRoot.value.clientHeight;

  effectComposer = new EffectComposer(renderer);
  effectComposer.addPass(new RenderPass(scene, camera));

  outlinePass = new OutlinePass(new THREE.Vector2(width, height), scene, camera);
  outlinePass.visibleEdgeColor = new THREE.Color(outlineVisibleEdgeColor.value);
  outlinePass.hiddenEdgeColor = new THREE.Color(outlineHiddenEdgeColor.value);
  outlinePass.edgeGlow = outlineEdgeGlow.value;
  outlinePass.edgeThickness = outlineEdgeThickness.value;
  outlinePass.edgeStrength = outlineEdgeStrength.value;
  outlinePass.pulsePeriod = outlinePulsePeriod.value;
  outlinePass.selectedObjects = [];
  effectComposer.addPass(outlinePass);

  effectFXAA = new ShaderPass(FXAAShader);
  syncFxaaResolution(width, height);
  effectComposer.addPass(effectFXAA);
  effectComposer.addPass(new OutputPass());
}

function addLights() {
  scene.add(new THREE.AmbientLight(0xffffff, 2));

  const keyLight = new THREE.PointLight(0xffffff, 3);
  keyLight.position.set(5, 5, 5);
  scene.add(keyLight);

  const fillLight = new THREE.PointLight(0x8888ff, 1.5);
  fillLight.position.set(-5, 3, -5);
  scene.add(fillLight);

  const topLight = new THREE.DirectionalLight(0xffffff, 2);
  topLight.position.set(0, 10, 0);
  scene.add(topLight);
}

function loadEnvironment() {
  environmentPreloadStore.preload("/yun.hdr").then((texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
    scene.background = texture;
  }).catch((error) => {
    console.error("Failed to load environment texture: /yun.hdr", error);
  });
}

function loadModel(
  url,
  position = [0, 0, 0],
  scale = 1,
  parent = scene,
  onComplete = null,
) {
  gltfPreloadStore.instantiateWithAnimations(url).then(({ scene: model, animations }) => {
    model.position.set(...position);
    model.scale.setScalar(scale);
    parent.add(model);
    onComplete?.(null, model, animations);
  }).catch((error) => {
    console.error(`Failed to load model: ${url}`, error);
    onComplete?.(error, null, []);
  });
}

function loadOutsideModels() {
  outsideModelsFinished = 0;
  const totalOutsideModels = OUTSIDE_BASE_MODEL_URLS.length + BUILDING_DEFS.length;

  OUTSIDE_BASE_MODEL_URLS.forEach((url) => {
    loadModel(url, [0, 0, 0], 1, outsideSceneGroup, () => {
      markOutsideModelFinished(totalOutsideModels);
    });
  });

  BUILDING_DEFS.forEach((definition) => {
    loadModel(definition.url, [0, 0, 0], 1, outsideSceneGroup, (error, model) => {
      if (!error && model) {
        registerInteractiveBuilding(definition, model);
      }

      markOutsideModelFinished(totalOutsideModels);
    });
  });
}

function syncSceneVisibility() {
  const isOutside = sceneMode.value === "outside";
  outsideSceneGroup.visible = isOutside;
  deviceSceneGroup.visible = isOutside;
  insideSceneGroup.visible = !isOutside;
  if (pathRecordingGround) {
    pathRecordingGround.visible = isOutside;
  }
  if (outsideEdgeShadow) {
    outsideEdgeShadow.visible = isOutside;
  }
}

function ensureInsidePrisonhouseLoaded() {
  if (insideSceneModel) {
    return Promise.resolve(insideSceneModel);
  }

  return new Promise((resolve, reject) => {
    loadModel(INSIDE_PRISONHOUSE_URL, [0, 0, 0], 1, insideSceneGroup, (error, model) => {
      if (error || !model) {
        reject(error ?? new Error("Failed to load inside scene"));
        return;
      }

      insideSceneModel = model;
      resolve(model);
    });
  });
}

function resolveInsideRobotScale() {
  return resolveDeviceDisplayScale(INSIDE_ROBOT_DEF.scale, "robot", "inside");
}

function resolveInsideRobotDevice() {
  return onlineDevices.value.find((device) => device.id === INSIDE_ROBOT_DEVICE_ID) ?? null;
}

function syncInsideRobotOnlineState() {
  if (!insideRobotSceneInstance) return;

  const insideRobotDevice = resolveInsideRobotDevice();
  insideRobotSceneInstance.model.visible = Boolean(insideRobotDevice);

  if (!insideRobotDevice) {
    clearDeviceRoute(insideRobotSceneInstance);
    return;
  }

  if (!insideRobotSceneInstance.pathMotion && insideRobotDevice.scene?.path) {
    insideRobotSceneInstance.pathMotion = createDevicePathMotion(insideRobotDevice.scene.path);
    insideRobotSceneInstance.progress = 0;
    resetRouteActionState(insideRobotSceneInstance);
  }
}

function ensureInsideRobotLoaded() {
  if (insideRobotSceneInstance) {
    return Promise.resolve(insideRobotSceneInstance.model);
  }

  if (insideRobotLoadPromise) {
    return insideRobotLoadPromise;
  }

  insideRobotLoadPromise = new Promise((resolve, reject) => {
    loadModel(
      INSIDE_ROBOT_URL,
      INSIDE_ROBOT_DEF.position,
      resolveInsideRobotScale(),
      insideSceneGroup,
      (error, model, animations = []) => {
        if (error || !model) {
          insideRobotLoadPromise = null;
          reject(error ?? new Error("Failed to load inside robot"));
          return;
        }

        normalizeDeviceModelOrigin(model);
        model.name = "inside-scene-robot";
        model.position.set(...INSIDE_ROBOT_DEF.position);
        model.rotation.set(...INSIDE_ROBOT_DEF.rotation);
        model.scale.setScalar(resolveInsideRobotScale());
        model.userData.deviceId = INSIDE_ROBOT_DEVICE_ID;
        model.userData.deviceType = "robot";
        model.userData.insideSceneRobot = true;
        insideRobotSceneInstance = createSceneDeviceInstance({
          model,
          deviceId: INSIDE_ROBOT_DEVICE_ID,
          baseScale: INSIDE_ROBOT_DEF.scale,
          deviceType: "robot",
          sceneMode: "inside",
          path: resolveInsideRobotDevice()?.scene?.path,
          animationMixer: createDeviceAnimationMixer(model, animations),
          routeParent: insideSceneGroup,
        });
        syncInsideRobotOnlineState();
        syncSelectedDeviceRoute();
        insideRobotLoadPromise = null;
        resolve(model);
      },
    );
  });

  return insideRobotLoadPromise;
}

function ensureInsideSceneLoaded() {
  if (insideSceneLoadPromise) {
    return insideSceneLoadPromise;
  }

  insideSceneLoadPromise = Promise.all([
    ensureInsidePrisonhouseLoaded(),
    ensureInsideRobotLoaded(),
  ]).then(([model]) => model).finally(() => {
    insideSceneLoadPromise = null;
  });

  return insideSceneLoadPromise;
}

function resolveInsideSceneCameraFrame() {
  return {
    position: new THREE.Vector3(...INSIDE_SCENE_CAMERA_FRAME.position),
    target: new THREE.Vector3(...INSIDE_SCENE_CAMERA_FRAME.target),
  };
}

function applyInsideSceneCameraProjection() {
  if (!camera) {
    return;
  }

  camera.fov = INSIDE_SCENE_CAMERA_FRAME.fov;
  camera.near = INSIDE_SCENE_CAMERA_FRAME.near;
  camera.far = INSIDE_SCENE_CAMERA_FRAME.far;
  camera.updateProjectionMatrix();
  cameraFov.value = INSIDE_SCENE_CAMERA_FRAME.fov;
  cameraNear.value = INSIDE_SCENE_CAMERA_FRAME.near;
  cameraFar.value = INSIDE_SCENE_CAMERA_FRAME.far;
}

function focusInsideScene() {
  if (!camera || !controls) {
    return;
  }

  const frame = resolveInsideSceneCameraFrame();
  applyInsideSceneCameraProjection();
  camera.position.copy(frame.position);
  controls.target.copy(frame.target);
  controls.update();
  syncCurrentCameraSnapshot();
}

function applySceneModeFrame(mode) {
  if (!camera || !controls) {
    return;
  }

  if (mode === "inside") {
    focusInsideScene();
    return;
  }

  resetCamera();
}

function prepareSceneTransitionFrames(targetMode) {
  sceneTransitionState.startPosition.copy(camera.position);
  sceneTransitionState.startTarget.copy(controls.target);

  if (targetMode === "inside") {
    const insideFrame = resolveInsideSceneCameraFrame();
    sceneTransitionState.endPosition.copy(insideFrame.position);
    sceneTransitionState.endTarget.copy(insideFrame.target);
    return;
  }

  if (targetMode === "outside") {
    const outsideFrame = resolveOutsideSceneCameraFrame();
    sceneTransitionState.endPosition.copy(outsideFrame.position);
    sceneTransitionState.endTarget.copy(outsideFrame.target);
    return;
  }

  sceneTransitionState.endPosition.copy(sceneTransitionState.startPosition);
  sceneTransitionState.endTarget.copy(sceneTransitionState.startTarget);
}

function applySceneTransitionFrame() {
  if (!camera || !controls) {
    return;
  }

  if (sceneTransitionMode.value !== "push-fade") {
    return;
  }

  const easedProgress = easeSceneTransitionProgress(sceneTransitionProgress.value);

  sceneTransitionTempD.lerpVectors(
    sceneTransitionState.startPosition,
    sceneTransitionState.endPosition,
    easedProgress,
  );
  camera.position.copy(sceneTransitionTempD);
  controls.target.lerpVectors(
    sceneTransitionState.startTarget,
    sceneTransitionState.endTarget,
    easedProgress,
  );
}

function finishSceneTransition() {
  if (sceneTransitionMode.value === "push-fade" && camera && controls) {
    camera.position.copy(sceneTransitionState.endPosition);
    controls.target.copy(sceneTransitionState.endTarget);
    controls.update();
    syncCurrentCameraSnapshot();
  }

  isSceneTransitionActive.value = false;
  sceneTransitionProgress.value = 0;
  sceneTransitionTargetMode.value = null;
  sceneTransitionState.switchApplied = false;
  sceneTransitionState.buildingId = null;
  sceneTransitionState.resolve?.();
  sceneTransitionState.resolve = null;
}

async function runSceneTransition(targetMode, options = {}) {
  if (isSceneTransitionActive.value || sceneMode.value === targetMode) return;

  sceneTransitionTargetMode.value = targetMode;
  sceneTransitionProgress.value = 0;
  isSceneTransitionActive.value = true;
  sceneTransitionState.switchApplied = false;
  sceneTransitionState.buildingId = options.buildingId ?? null;
  prepareSceneTransitionFrames(targetMode, options);

  await new Promise((resolve) => {
    sceneTransitionState.resolve = resolve;
  });
}

const outsideOnlineDevices = computed(() => (
  onlineDevices.value.filter((device) => (device.sceneMode ?? "outside") === "outside")
));
const deviceSceneEntries = computed(() => buildDeviceSceneEntries(outsideOnlineDevices.value));
const selectedDeviceSceneEntry = computed(() => (
  deviceSceneEntries.value.find((entry) => entry.deviceId === selectedDeviceId.value) ?? null
));
const canConfirmRecordedPath = computed(() => recordedPathPoints.value.length >= 2);

let pathRecordingGround = null;
let pathRecordingPreview = null;
let pathRecordingPointMarkers = null;
const pathRecordingPickPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function createSceneDeviceInstance({
  model,
  deviceId,
  baseScale,
  deviceType,
  sceneMode: deviceSceneMode = "outside",
  path,
  animationMixer,
  routeParent,
}) {
  return {
    model,
    deviceId,
    baseScale,
    deviceType,
    sceneMode: deviceSceneMode,
    standingPose: captureDeviceStandingPose(model),
    animationPaused: false,
    pathMotion: path ? createDevicePathMotion(path) : null,
    progress: 0,
    routeMesh: null,
    animationMixer,
    routeParent,
    routeActionState: createRouteActionState(),
  };
}

function captureDeviceStandingPose(model) {
  const pose = new Map();
  model.traverse((object) => {
    if (object === model) return;
    pose.set(object.uuid, {
      position: object.position.clone(),
      quaternion: object.quaternion.clone(),
      scale: object.scale.clone(),
    });
  });
  return pose;
}

function applyDeviceStandingPose(instance) {
  if (!instance?.standingPose) return;
  instance.model.traverse((object) => {
    if (object === instance.model) return;
    const transform = instance.standingPose.get(object.uuid);
    if (!transform) return;
    object.position.copy(transform.position);
    object.quaternion.copy(transform.quaternion);
    object.scale.copy(transform.scale);
  });
  instance.model.updateMatrixWorld(true);
}

function setDeviceAnimationPaused(instance, paused) {
  if (!instance?.animationMixer || instance.animationPaused === paused) return;

  instance.animationPaused = paused;
  const actions = instance.animationMixer.deviceActions ?? [];

  if (paused) {
    actions.forEach((action) => {
      action.paused = true;
      action.reset();
    });
    instance.animationMixer.setTime(0);
    applyDeviceStandingPose(instance);
    return;
  }

  actions.forEach((action) => {
    action.paused = false;
    action.play();
  });
}

function isRoutePauseActionActive(instance) {
  return instance.routeActionState.active?.type === "pause";
}

function syncDeviceRouteProgress(instance) {
  if (!instance?.pathMotion) return;
  setDeviceRouteProgress(instance.deviceId, instance.progress * 100);
}

function createRouteActionState() {
  return {
    cycle: 0,
    executedKeys: new Set(),
    queue: [],
    active: null,
  };
}

function resetRouteActionState(instance) {
  if (!instance) return;
  instance.routeActionState = createRouteActionState();
}

function getSceneDeviceInstance(deviceId) {
  if (!deviceId) return null;
  return deviceSceneInstances.get(deviceId)
    ?? (insideRobotSceneInstance?.deviceId === deviceId ? insideRobotSceneInstance : null);
}

function getSelectedSceneDeviceInstance() {
  return getSceneDeviceInstance(selectedDevice.value?.id ?? selectedDeviceId.value);
}

function forEachSceneDeviceInstance(callback) {
  deviceSceneInstances.forEach((instance, deviceId) => {
    callback(instance, deviceId);
  });

  if (insideRobotSceneInstance) {
    callback(insideRobotSceneInstance, insideRobotSceneInstance.deviceId);
  }
}

function clearDeviceSceneInstances() {
  deviceSceneInstances.forEach((instance) => {
    clearDeviceRoute(instance);
    instance.animationMixer?.stopAllAction();
    instance.animationMixer?.uncacheRoot(instance.model);
    const { model } = instance;
    deviceSceneGroup.remove(model);
  });
  deviceSceneInstances.clear();
}

function clearDeviceRoute(instance) {
  if (!instance?.routeMesh) return;

  instance.routeParent.remove(instance.routeMesh);
  instance.routeMesh.traverse((object) => {
    object.geometry?.dispose?.();
    if (Array.isArray(object.material)) {
      object.material.forEach((material) => material?.dispose?.());
    } else {
      object.material?.dispose?.();
    }
  });
  instance.routeMesh = null;
}

function syncSelectedDeviceRoute() {
  forEachSceneDeviceInstance((instance, deviceId) => {
    if (selectedDeviceId.value !== deviceId || !instance.pathMotion) {
      clearDeviceRoute(instance);
      return;
    }

    if (!instance.routeMesh) {
      instance.routeMesh = createDevicePathTube(instance.pathMotion.curve, {
        tubeRadius: instance.pathMotion.tubeRadius,
        closed: instance.pathMotion.closed,
      });
      instance.routeParent.add(instance.routeMesh);
    }
  });
}

function resolveDeviceScaleMultiplier(deviceType, deviceSceneMode = "outside") {
  if (deviceType === "robot") {
    return deviceSceneMode === "inside"
      ? insideRobotScaleMultiplier.value
      : outsideRobotScaleMultiplier.value;
  }

  if (deviceType === "dog") {
    return outsideDogScaleMultiplier.value;
  }

  if (deviceType === "uav") {
    return outsideUavScaleMultiplier.value;
  }

  return 1;
}

function resolveDeviceDisplayScale(baseScale, deviceType, deviceSceneMode = "outside") {
  return baseScale * resolveDeviceScaleMultiplier(deviceType, deviceSceneMode);
}

function applyDeviceScaleMultiplier() {
  forEachSceneDeviceInstance((instance) => {
    instance.model.scale.setScalar(
      resolveDeviceDisplayScale(instance.baseScale, instance.deviceType, instance.sceneMode),
    );
  });
}

function createDeviceAnimationMixer(model, animations = []) {
  if (!animations.length) {
    return null;
  }

  const mixer = new THREE.AnimationMixer(model);
  mixer.deviceActions = animations.map((clip) => mixer.clipAction(clip));
  mixer.deviceActions.forEach((action) => {
    action.play();
  });
  return mixer;
}

function addPathRecordingGround() {
  pathRecordingGround = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 180),
    new THREE.MeshBasicMaterial({
      visible: false,
      side: THREE.DoubleSide,
    }),
  );
  pathRecordingGround.name = "path-recording-ground";
  pathRecordingGround.rotation.x = -Math.PI / 2;
  pathRecordingGround.position.set(0, 0, 0);
  pathRecordingGround.userData.isPathRecordingGround = true;
  scene.add(pathRecordingGround);
}

function disposeObject3D(object) {
  object?.traverse((child) => {
    child.geometry?.dispose?.();
    if (Array.isArray(child.material)) {
      child.material.forEach((material) => material?.dispose?.());
    } else {
      child.material?.dispose?.();
    }
  });
}

function clearPathRecordingPreview() {
  if (pathRecordingPreview) {
    scene.remove(pathRecordingPreview);
    disposeObject3D(pathRecordingPreview);
    pathRecordingPreview = null;
  }

  if (pathRecordingPointMarkers) {
    scene.remove(pathRecordingPointMarkers);
    disposeObject3D(pathRecordingPointMarkers);
    pathRecordingPointMarkers = null;
  }
}

function updatePathRecordingPreview() {
  if (!scene) return;

  clearPathRecordingPreview();

  const points = recordedPathPoints.value;
  if (!points.length) return;

  const previewGroup = new THREE.Group();
  previewGroup.name = "path-recording-preview";

  points.forEach((point) => {
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 16, 10),
      new THREE.MeshBasicMaterial({
        color: 0x1f9cff,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        depthTest: false,
      }),
    );
    marker.position.set(...point);
    marker.renderOrder = 31;
    previewGroup.add(marker);
  });

  pathRecordingPointMarkers = previewGroup;
  scene.add(pathRecordingPointMarkers);

  const previewPoints = resolveRecordedPathPreviewPoints(points, {
    closed: isRecordedPathClosed.value,
  });
  if (previewPoints.length < 2) return;

  const geometry = new THREE.BufferGeometry().setFromPoints(previewPoints);
  const material = new THREE.LineBasicMaterial({
    color: 0x1597ff,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    depthTest: false,
  });

  pathRecordingPreview = new THREE.Line(geometry, material);
  pathRecordingPreview.name = "path-recording-preview-line";
  pathRecordingPreview.renderOrder = 30;
  scene.add(pathRecordingPreview);
}

function setPathRecordingEnabled(enabled) {
  isRecordingPath.value = enabled;
  if (enabled) {
    pauseDeviceLookAt();
  }
  updateSceneCursor(enabled ? "crosshair" : "");
  routeRecordMessage.value = enabled
    ? "点击场景地面添加路径点"
    : "开启后点击场景地面打点";
}

function togglePathRecording() {
  setPathRecordingEnabled(!isRecordingPath.value);
}

function undoRecordedPath() {
  recordedPathPoints.value = undoRecordedPathPoint(recordedPathPoints.value);
  recordedPathActions.value = recordedPathActions.value.filter((action) => (
    action.pointIndex < recordedPathPoints.value.length
  ));
  syncRouteActionDraftPointIndex();
  routeRecordMessage.value = recordedPathPoints.value.length
    ? `已记录 ${recordedPathPoints.value.length} 个点`
    : "已撤销到空路径";
  updatePathRecordingPreview();
}

function clearRecordedPath() {
  recordedPathPoints.value = clearRecordedPathPoints();
  recordedPathActions.value = [];
  isRecordedPathActionEnabled.value = false;
  showRouteActionDialog.value = false;
  routeActionEditingPointIndex.value = null;
  routeRecordMessage.value = isRecordingPath.value
    ? "已清空，继续点击地面打点"
    : "开启后点击场景地面打点";
  clearPathRecordingPreview();
}

function toggleRecordedPathClosed() {
  isRecordedPathClosed.value = !isRecordedPathClosed.value;
  updatePathRecordingPreview();
}

function roundRoutePointValue(value) {
  const nextValue = Number.parseFloat(value);
  if (!Number.isFinite(nextValue)) return null;
  return Number(nextValue.toFixed(3));
}

function updateRecordedPathPointCoordinate(pointIndex, coordinateIndex, value) {
  const nextValue = roundRoutePointValue(value);
  if (nextValue === null) return;

  recordedPathPoints.value = recordedPathPoints.value.map((point, index) => {
    if (index !== pointIndex) return point;

    const nextPoint = [...point];
    nextPoint[coordinateIndex] = nextValue;
    return nextPoint;
  });
  updatePathRecordingPreview();
}

function selectRouteEditorPoint(pointIndex) {
  routeEditorPointIndex.value = clampRouteActionPointIndex(pointIndex);
}

function removeRecordedPathPoint(pointIndex) {
  recordedPathPoints.value = recordedPathPoints.value.filter((_, index) => index !== pointIndex);
  recordedPathActions.value = recordedPathActions.value
    .filter((action) => action.pointIndex !== pointIndex)
    .map((action) => ({
      ...action,
      pointIndex: action.pointIndex > pointIndex ? action.pointIndex - 1 : action.pointIndex,
    }));
  selectRouteEditorPoint(Math.min(routeEditorPointIndex.value, recordedPathPoints.value.length - 1));
  syncRouteActionDraftPointIndex();
  routeActionJsonText.value = serializeActivePointRouteActions();
  updatePathRecordingPreview();
}

function clampRouteActionPointIndex(index) {
  const maxIndex = Math.max(recordedPathPoints.value.length - 1, 0);
  const nextIndex = Number.parseInt(index, 10);

  if (!Number.isInteger(nextIndex)) return 0;
  return THREE.MathUtils.clamp(nextIndex, 0, maxIndex);
}

function syncRouteActionDraftPointIndex() {
  routeActionDraft.value = {
    ...routeActionDraft.value,
    pointIndex: clampRouteActionPointIndex(routeActionDraft.value.pointIndex),
  };
}

function setRecordedPathActionEnabled(enabled) {
  isRecordedPathActionEnabled.value = enabled;

  if (!enabled) {
    showRouteActionDialog.value = false;
    recordedPathActions.value = [];
    routeActionEditingPointIndex.value = null;
  }
}

function toggleRecordedPathActionEnabled(event) {
  setRecordedPathActionEnabled(event.target.checked);
}

function closeRouteActionDialog() {
  showRouteActionDialog.value = false;
  routeActionEditingPointIndex.value = null;
}

function openRouteActionDialogForPoint(pointIndex) {
  routeActionEditingPointIndex.value = clampRouteActionPointIndex(pointIndex);
  routeActionDraft.value = {
    ...routeActionDraft.value,
    pointIndex: routeActionEditingPointIndex.value,
  };
  showRouteActionDialog.value = true;
  routeActionJsonText.value = serializeActivePointRouteActions();
}

function addRecordedPathAction() {
  if (routeActionEditingPointIndex.value === null || !recordedPathPoints.value.length) {
    routeRecordMessage.value = "请先添加路径点，再录入动作";
    return;
  }

  const draft = routeActionDraft.value;
  const nextAction = draft.type === "pause"
    ? {
        type: "pause",
        pointIndex: clampRouteActionPointIndex(draft.pointIndex),
        durationSeconds: draft.durationSeconds,
      }
    : {
        type: "turn",
        pointIndex: clampRouteActionPointIndex(draft.pointIndex),
        angle: draft.angle,
      };
  const [normalizedAction] = normalizeRecordedPathActions([nextAction]);

  if (!normalizedAction) {
    routeRecordMessage.value = draft.type === "pause"
      ? "暂停时长需大于 0 秒"
      : "转向角度需为有效数字";
    return;
  }

  recordedPathActions.value = [
    ...recordedPathActions.value,
    normalizedAction,
  ];
  routeActionJsonText.value = serializeActivePointRouteActions();
  routeRecordMessage.value = `已录入 ${recordedPathActions.value.length} 个动作`;
}

function removeRecordedPathAction(index) {
  const actionToRemove = activePointRecordedPathActions.value[index];
  if (!actionToRemove) return;

  recordedPathActions.value = recordedPathActions.value.filter((_, actionIndex) => (
    actionIndex !== actionToRemove.index
  ));
  routeActionJsonText.value = serializeActivePointRouteActions();
}

function addRouteEditorPointAction(type = "turn") {
  if (!recordedPathPoints.value.length) return;

  const pointIndex = clampRouteActionPointIndex(routeEditorPointIndex.value);
  const nextAction = type === "pause"
    ? { type: "pause", pointIndex, durationSeconds: 3 }
    : { type: "turn", pointIndex, angle: 90 };

  recordedPathActions.value = [
    ...recordedPathActions.value,
    nextAction,
  ];
  isRecordedPathActionEnabled.value = true;
  routeRecordMessage.value = `已为第 ${pointIndex + 1} 点新增动作`;
}

function updateRouteEditorPointActionType(actionIndex, type) {
  const currentAction = recordedPathActions.value[actionIndex];
  if (!currentAction) return;

  const nextAction = type === "pause"
    ? {
        type: "pause",
        pointIndex: currentAction.pointIndex,
        durationSeconds: currentAction.durationSeconds ?? 3,
      }
    : {
        type: "turn",
        pointIndex: currentAction.pointIndex,
        angle: currentAction.angle ?? 90,
      };

  recordedPathActions.value = recordedPathActions.value.map((action, index) => (
    index === actionIndex ? nextAction : action
  ));
}

function updateRouteEditorPointActionValue(actionIndex, value) {
  const currentAction = recordedPathActions.value[actionIndex];
  if (!currentAction) return;

  const numericValue = Number.parseFloat(value);
  if (!Number.isFinite(numericValue)) return;

  const nextAction = currentAction.type === "pause"
    ? {
        ...currentAction,
        durationSeconds: Math.max(0.1, Number(numericValue.toFixed(1))),
      }
    : {
        ...currentAction,
        angle: Number(numericValue.toFixed(1)),
      };

  recordedPathActions.value = recordedPathActions.value.map((action, index) => (
    index === actionIndex ? nextAction : action
  ));
}

function removeRouteEditorPointAction(actionIndex) {
  recordedPathActions.value = recordedPathActions.value.filter((_, index) => index !== actionIndex);
}

function formatRecordedPathAction(action) {
  const pointLabel = `第 ${action.pointIndex + 1} 点`;
  if (action.type === "pause") {
    return `${pointLabel} 暂停 ${action.durationSeconds}s`;
  }

  return `${pointLabel} 转向 ${action.angle}°`;
}

function serializeActivePointRouteActions() {
  const actions = activePointRecordedPathActions.value.map(({ action }) => {
    if (action.type === "pause") {
      return {
        type: "pause",
        durationSeconds: action.durationSeconds,
      };
    }

    return {
      type: "turn",
      angle: action.angle,
    };
  });

  return JSON.stringify({ actions }, null, 2);
}

async function copyActivePointRouteActionsJson() {
  const jsonText = serializeActivePointRouteActions();
  routeActionJsonText.value = jsonText;

  try {
    await navigator.clipboard?.writeText(jsonText);
    routeRecordMessage.value = "当前点动作 JSON 已复制";
  } catch {
    routeRecordMessage.value = "已生成 JSON，可手动复制";
  }
}

function resolvePastedRouteActionsJson(value) {
  const parsed = JSON.parse(value);
  const actions = Array.isArray(parsed) ? parsed : parsed?.actions;

  if (!Array.isArray(actions)) {
    return [];
  }

  const pointIndex = clampRouteActionPointIndex(routeActionDraft.value.pointIndex);
  return normalizeRecordedPathActions(actions.map((action) => ({
    ...action,
    pointIndex,
  })));
}

function pasteActivePointRouteActionsJson() {
  if (routeActionEditingPointIndex.value === null) {
    routeRecordMessage.value = "请先选择动作点位";
    return;
  }

  try {
    const actions = resolvePastedRouteActionsJson(routeActionJsonText.value);
    if (!actions.length) {
      routeRecordMessage.value = "JSON 中没有有效动作";
      return;
    }

    const pointIndex = clampRouteActionPointIndex(routeActionDraft.value.pointIndex);
    recordedPathActions.value = [
      ...recordedPathActions.value.filter((action) => action.pointIndex !== pointIndex),
      ...actions,
    ];
    routeActionJsonText.value = serializeActivePointRouteActions();
    routeRecordMessage.value = `已粘贴 ${actions.length} 个动作`;
  } catch {
    routeRecordMessage.value = "动作 JSON 格式不正确";
  }
}

function createRecordedPathDraft() {
  return finalizeRecordedPath(
    recordedPathPoints.value,
    selectedDevice.value?.scene?.path,
    {
      closed: isRecordedPathClosed.value,
      actions: isRecordedPathActionEnabled.value ? recordedPathActions.value : [],
    },
  );
}

function applySelectedDevicePath(nextPath) {
  const didSave = saveSelectedDeviceScenePath(nextPath);
  const instance = getSelectedSceneDeviceInstance();
  if (instance) {
    instance.pathMotion = createDevicePathMotion(nextPath);
    instance.progress = 0;
    resetRouteActionState(instance);
    clearDeviceRoute(instance);
    syncSelectedDeviceRoute();
  }

  return didSave;
}

function openRouteEditorDialog() {
  const currentPath = selectedDevice.value?.scene?.path;
  if (!selectedDevice.value || !currentPath?.points?.length) {
    routeRecordMessage.value = "当前机器人暂无可编辑路线";
    return;
  }

  recordedPathPoints.value = currentPath.points.map((point) => [...point]);
  recordedPathActions.value = normalizeRecordedPathActions(currentPath.actions);
  isRecordedPathClosed.value = Boolean(currentPath.closed);
  isRecordedPathActionEnabled.value = recordedPathActions.value.length > 0;
  routeEditorPointIndex.value = 0;
  showRouteEditorDialog.value = true;
  updatePathRecordingPreview();
}

function closeRouteEditorDialog() {
  showRouteEditorDialog.value = false;
}

function saveEditedRoute() {
  if (!canConfirmRecordedPath.value) {
    routeRecordMessage.value = "至少需要 2 个点才能保存路线";
    return;
  }

  const didSave = applySelectedDevicePath(createRecordedPathDraft());
  showRouteEditorDialog.value = false;
  clearPathRecordingPreview();
  routeRecordMessage.value = didSave
    ? "已保存当前机器人路线与动作"
    : "路线已更新，但本地存储不可用";
}

function runRecordedPathPreview() {
  if (!selectedDevice.value) {
    routeRecordMessage.value = "请先在设备列表选择一台在线设备";
    return;
  }

  if (!canConfirmRecordedPath.value) {
    routeRecordMessage.value = "至少需要 2 个点才能试运行";
    return;
  }

  const instance = getSelectedSceneDeviceInstance();
  if (!instance) {
    routeRecordMessage.value = "当前设备模型尚未加载完成";
    return;
  }

  instance.pathMotion = createDevicePathMotion(createRecordedPathDraft());
  instance.progress = 0;
  resetRouteActionState(instance);
  clearDeviceRoute(instance);
  syncSelectedDeviceRoute();
  routeRecordMessage.value = isRecordedPathClosed.value
    ? "正在循环试运行当前路线"
    : "正在试运行当前路线";
}

function confirmRecordedPath() {
  if (!selectedDevice.value) {
    routeRecordMessage.value = "请先在设备列表选择一台在线设备";
    return;
  }

  if (!canConfirmRecordedPath.value) {
    routeRecordMessage.value = "至少需要 2 个点才能生成路线";
    return;
  }

  const nextPath = createRecordedPathDraft();
  const didSave = applySelectedDevicePath(nextPath);
  setPathRecordingEnabled(false);
  recordedPathPoints.value = clearRecordedPathPoints();
  recordedPathActions.value = [];
  isRecordedPathActionEnabled.value = false;
  showRouteActionDialog.value = false;
  routeActionEditingPointIndex.value = null;
  clearPathRecordingPreview();
  routeRecordMessage.value = didSave
    ? "已保存为当前设备永久线路"
    : "已生成线路，但本地存储不可用";
}

function syncDeviceSceneInstances(entries) {
  deviceSceneSyncToken += 1;
  const syncToken = deviceSceneSyncToken;

  clearDeviceSceneInstances();

  entries.forEach((entry) => {
    loadModel(
      entry.url,
      entry.position,
      resolveDeviceDisplayScale(entry.scale, entry.type, "outside"),
      deviceSceneGroup,
      (error, model, animations = []) => {
        if (syncToken !== deviceSceneSyncToken) {
          if (model) {
            deviceSceneGroup.remove(model);
          }
          return;
        }
        if (error || !model) return;

        normalizeDeviceModelOrigin(model);
        model.name = entry.deviceId;
        model.position.set(...entry.position);
        model.rotation.set(...entry.rotation);
        model.userData.deviceId = entry.deviceId;
        model.userData.deviceType = entry.type;

        const pathMotion = entry.path ? createDevicePathMotion(entry.path) : null;
        const initialSample = pathMotion?.sample(0) ?? null;
        const animationMixer = createDeviceAnimationMixer(model, animations);

        if (initialSample) {
          model.position.copy(initialSample.position);
          model.lookAt(initialSample.position.clone().add(initialSample.tangent));
        }

        deviceSceneInstances.set(entry.deviceId, createSceneDeviceInstance({
          model,
          deviceId: entry.deviceId,
          baseScale: entry.scale,
          deviceType: entry.type,
          sceneMode: "outside",
          path: entry.path,
          animationMixer,
          routeParent: deviceSceneGroup,
        }));

        syncSelectedDeviceRoute();
      },
    );
  });
}

function focusSelectedDevice(entry) {
  if (!camera || !controls || !entry) return;

  deviceFocusTarget.active = true;
  deviceFocusTarget.trackingDeviceId = entry.deviceId;
}

function pauseDeviceLookAt() {
  deviceFocusTarget.active = false;
  deviceFocusTarget.trackingDeviceId = null;
  setSelectedDeviceScreenPosition(null);
  setSelectedDeviceFocusFrame(null);
}

function resolveSelectedDeviceHudModel() {
  return getSelectedSceneDeviceInstance()?.model ?? null;
}

function syncSelectedDeviceHudPosition() {
  if (!renderer || !camera || !selectedDeviceId.value) {
    setSelectedDeviceScreenPosition(null);
    setSelectedDeviceFocusFrame(null);
    return;
  }

  const selectedModel = resolveSelectedDeviceHudModel();
  if (!selectedModel) {
    setSelectedDeviceScreenPosition(null);
    setSelectedDeviceFocusFrame(null);
    return;
  }

  const bounds = new THREE.Box3().setFromObject(selectedModel);
  const screenFrame = resolveDeviceScreenFrame(bounds, camera, {
    width: renderer.domElement.clientWidth,
    height: renderer.domElement.clientHeight,
  });

  if (!screenFrame) {
    setSelectedDeviceScreenPosition(null);
    setSelectedDeviceFocusFrame(null);
    return;
  }

  setSelectedDeviceScreenPosition(screenFrame.screenPosition);
  setSelectedDeviceFocusFrame(screenFrame.focusFrame);
}

function resolveRouteActionKey(action, cycle) {
  return `${cycle}:${action.order}`;
}

function syncRouteActionCycle(instance, previousProgress, nextProgress) {
  if (!instance.pathMotion.closed || nextProgress >= previousProgress) return;

  instance.routeActionState.cycle += 1;
  instance.routeActionState.executedKeys.clear();
}

function isRouteActionReached(action, previousProgress, nextProgress, closed) {
  if (closed && nextProgress < previousProgress) {
    return action.progress >= previousProgress || action.progress <= nextProgress;
  }

  return action.progress >= previousProgress && action.progress <= nextProgress;
}

function queueReachedRouteActions(instance, previousProgress, nextProgress) {
  const { pathMotion, routeActionState } = instance;
  if (!pathMotion?.actions?.length) return [];

  const reachedActions = pathMotion.actions.filter((action) => {
    const key = resolveRouteActionKey(action, routeActionState.cycle);
    return !routeActionState.executedKeys.has(key)
      && isRouteActionReached(action, previousProgress, nextProgress, pathMotion.closed);
  });

  if (!reachedActions.length) return [];

  reachedActions.forEach((action) => {
    routeActionState.executedKeys.add(resolveRouteActionKey(action, routeActionState.cycle));
  });
  routeActionState.queue.push(...reachedActions);
  return reachedActions;
}

function startNextRouteAction(instance, options = {}) {
  const { routeActionState } = instance;
  if (routeActionState.active || !routeActionState.queue.length) return;

  const nextAction = routeActionState.queue.shift();
  if (options.alignToPath !== false) {
    const sample = instance.pathMotion.sample(nextAction.progress);
    instance.model.position.copy(sample.position);
    instance.model.lookAt(sample.position.clone().add(sample.tangent));
  }
  routeActionState.active = {
    ...nextAction,
    elapsed: 0,
    startRotationY: instance.model.rotation.y,
    duration: nextAction.type === "pause"
      ? nextAction.durationSeconds
      : ROUTE_TURN_ACTION_SECONDS,
  };

  setDeviceAnimationPaused(instance, nextAction.type === "pause");
}

function updateActiveRouteAction(instance, deltaSeconds) {
  const activeAction = instance.routeActionState.active;
  if (!activeAction) return false;

  activeAction.elapsed += deltaSeconds;

  if (activeAction.type === "turn") {
    const progress = activeAction.duration
      ? THREE.MathUtils.clamp(activeAction.elapsed / activeAction.duration, 0, 1)
      : 1;
    const targetRotation = THREE.MathUtils.degToRad(activeAction.angle);
    instance.model.rotation.y = activeAction.startRotationY + (targetRotation * progress);
  }

  if (activeAction.elapsed >= activeAction.duration) {
    instance.routeActionState.active = null;
    if (activeAction.type === "pause") {
      setDeviceAnimationPaused(instance, false);
    }
    const nextQueuedAction = instance.routeActionState.queue[0] ?? null;
    startNextRouteAction(instance, {
      alignToPath: nextQueuedAction?.progress !== activeAction.progress,
    });
  }

  return true;
}

function markOutsideModelFinished(totalOutsideModels) {
  outsideModelsFinished += 1;

  if (outsideModelsFinished === totalOutsideModels) {
    addOutsideEdgeShadow();
  }
}

function createBuildingLabel(definition, model, bounds) {
  const element = document.createElement("div");
  element.className = "building-label";

  const frame = document.createElement("img");
  frame.className = "building-label__frame";
  frame.src = "/lanhu/title.png";
  frame.alt = "";
  frame.setAttribute("aria-hidden", "true");

  const text = document.createElement("span");
  text.className = "building-label__text";
  text.textContent = definition.label;

  element.append(frame, text);

  const labelObject = new CSS2DObject(element);
  const anchorWorld = getLabelAnchorPosition(bounds, definition.labelOffset);
  const anchorLocal = model.worldToLocal(anchorWorld.clone());
  labelObject.position.copy(anchorLocal);
  labelObject.center.set(0.5, 1);
  return labelObject;
}

function registerInteractiveBuilding(definition, model) {
  model.userData.buildingId = definition.id;
  model.updateWorldMatrix(true, true);

  const bounds = new THREE.Box3().setFromObject(model);
  if (bounds.isEmpty()) return;

  const labelObject = createBuildingLabel(definition, model, bounds);

  interactiveBuildings.set(definition.id, {
    ...definition,
    root: model,
    labelObject,
  });

  model.add(labelObject);
}

function setHoveredOutlineObjects(rootOrNull) {
  if (!outlinePass) {
    return;
  }

  outlinePass.selectedObjects = collectOutlineMeshes(rootOrNull);
}

function clearHoveredOutlineObjects() {
  if (!outlinePass) {
    return;
  }

  outlinePass.selectedObjects = [];
}

function updatePointerFromEvent(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function findBuildingIdFromEvent(event) {
  if (sceneMode.value !== "outside") return null;
  if (isRecordingPath.value) return null;

  updatePointerFromEvent(event);
  raycaster.setFromCamera(pointer, camera);

  const intersections = raycaster.intersectObjects(outsideSceneGroup.children, true);
  const hitRoot = intersections.length
    ? resolveInteractiveBuildingRoot(intersections[0].object)
    : null;

  return hitRoot?.userData?.buildingId ?? null;
}

function findDeviceIdFromObject(object) {
  let current = object;

  while (current) {
    if (current.userData?.deviceId && getSceneDeviceInstance(current.userData.deviceId)) {
      return current.userData.deviceId;
    }
    current = current.parent;
  }

  return null;
}

function findDeviceIdFromEvent(event) {
  const targetModels = sceneMode.value === "inside"
    ? [insideRobotSceneInstance?.model].filter((model) => model?.visible)
    : [...deviceSceneInstances.values()].map((instance) => instance.model);

  if (!targetModels.length) return null;

  updatePointerFromEvent(event);
  raycaster.setFromCamera(pointer, camera);

  const intersections = raycaster.intersectObjects(targetModels, true);
  return intersections.length ? findDeviceIdFromObject(intersections[0].object) : null;
}

function setSceneCursor(cursor) {
  if (!renderer?.domElement) return;
  if (renderer.domElement.style.cursor === cursor) return;
  renderer.domElement.style.cursor = cursor;
}

function updateSceneCursor(cursor = "") {
  setSceneCursor(cursor);
}

function shouldIgnoreScenePointerEvent(event) {
  const target = event.target;
  if (!(target instanceof Element)) return false;

  return Boolean(target.closest([
    ".dashboard-hud__top",
    ".hud-panel",
    ".route-recorder-panel",
    ".route-action-dialog",
    ".route-editor-dialog",
    ".camera-snapshot-panel",
    ".control-panel",
    ".logout-chip",
    "button",
    "input",
    "select",
    "textarea",
    "a",
    "[role='button']",
  ].join(",")));
}

function toggleDeviceSelection(deviceId) {
  if (!deviceId) return false;

  if (selectedDeviceId.value === deviceId) {
    clearSelectedDevice();
  } else {
    selectDevice(deviceId);
  }

  return true;
}

function resolveDeviceSceneMode(device) {
  return device?.sceneMode ?? "outside";
}

async function enterInsideScene(buildingId) {
  if (sceneMode.value === "inside" || isSceneTransitionActive.value) {
    return;
  }

  hoveredBuildingId.value = null;
  clearHoveredOutlineObjects();
  clearSelectedDevice();
  setSelectedDeviceScreenPosition(null);
  setSelectedDeviceFocusFrame(null);
  if (isRecordingPath.value) {
    setPathRecordingEnabled(false);
  }
  clearPathRecordingPreview();
  await ensureInsideSceneLoaded();
  await runSceneTransition("inside", { buildingId });
}

async function returnToOutsideScene() {
  if (sceneMode.value !== "inside" || isSceneTransitionActive.value) {
    return;
  }

  await runSceneTransition("outside");
}

async function handleHudDeviceLocate(deviceId) {
  if (isSceneTransitionActive.value) {
    return;
  }

  const device = onlineDevices.value.find((item) => item.id === deviceId);
  if (!device) {
    return;
  }

  const targetMode = resolveDeviceSceneMode(device);
  if (selectedDeviceId.value === device.id && sceneMode.value === targetMode) {
    clearSelectedDevice();
    return;
  }

  if (targetMode === "inside" && sceneMode.value !== "inside") {
    await enterInsideScene(null);
  } else if (targetMode === "outside" && sceneMode.value !== "outside") {
    await returnToOutsideScene();
  }

  if (!isSceneTransitionActive.value && sceneMode.value === targetMode) {
    selectDevice(device.id);
  }
}

async function handleHudSceneChange(targetMode) {
  if (targetMode === sceneMode.value || isSceneTransitionActive.value) {
    return;
  }

  if (targetMode === "inside") {
    await enterInsideScene(null);
    return;
  }

  if (targetMode === "outside") {
    await returnToOutsideScene();
  }
}

async function handleScenePointerDown(event) {
  if (event.button !== 0) {
    return;
  }

  if (shouldIgnoreScenePointerEvent(event)) {
    return;
  }

  if (isSceneTransitionActive.value) {
    return;
  }

  if (!isRecordingPath.value) {
    const deviceId = findDeviceIdFromEvent(event);
    if (toggleDeviceSelection(deviceId)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    if (sceneMode.value === "inside") {
      return;
    }

    const buildingId = findBuildingIdFromEvent(event);
    if (buildingId) {
      event.preventDefault();
      event.stopImmediatePropagation();
      await enterInsideScene(buildingId);
    }
    return;
  }

  if (!pathRecordingGround) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  updatePointerFromEvent(event);
  raycaster.setFromCamera(pointer, camera);

  const [hit] = raycaster.intersectObject(pathRecordingGround, false);
  const hitPoint = hit?.point ?? raycaster.ray.intersectPlane(
    pathRecordingPickPlane,
    new THREE.Vector3(),
  );

  if (!hitPoint) {
    routeRecordMessage.value = "没有拾取到地面，请点场景地面区域";
    return;
  }

  recordedPathPoints.value = appendRecordedPathPoint(
    recordedPathPoints.value,
    hitPoint,
    selectedDevice.value?.type ?? "robot",
  );
  routeActionDraft.value = {
    ...routeActionDraft.value,
    pointIndex: recordedPathPoints.value.length - 1,
  };
  routeRecordMessage.value = `已记录 ${recordedPathPoints.value.length} 个点`;
  updatePathRecordingPreview();

  if (isRecordedPathActionEnabled.value) {
    openRouteActionDialogForPoint(recordedPathPoints.value.length - 1);
  }
}

function handlePointerMove(event) {
  if (isSceneTransitionActive.value) {
    hoveredBuildingId.value = null;
    clearHoveredOutlineObjects();
    updateSceneCursor("");
    return;
  }

  if (sceneMode.value === "inside") {
    hoveredBuildingId.value = null;
    clearHoveredOutlineObjects();
    const deviceId = findDeviceIdFromEvent(event);
    updateSceneCursor(deviceId ? "pointer" : "");
    return;
  }

  if (isRecordingPath.value) {
    updateSceneCursor("crosshair");
    return;
  }

  const deviceId = findDeviceIdFromEvent(event);
  const buildingId = findBuildingIdFromEvent(event);
  updateSceneCursor(deviceId || buildingId ? "pointer" : "");
  if (hoveredBuildingId.value === buildingId) return;

  hoveredBuildingId.value = buildingId;

  if (!buildingId) {
    clearHoveredOutlineObjects();
    return;
  }

  const building = interactiveBuildings.get(buildingId);
  setHoveredOutlineObjects(building?.root ?? null);
}

function handlePointerLeave() {
  updateSceneCursor("");
  if (hoveredBuildingId.value === null) return;

  hoveredBuildingId.value = null;
  clearHoveredOutlineObjects();
}

function addOutsideEdgeShadow() {
  if (!outsideSceneGroup.children.length) return;

  outsideSceneGroup.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3().setFromObject(outsideSceneGroup);
  if (bounds.isEmpty()) return;

  if (outsideEdgeShadow) {
    outsideEdgeShadow.geometry.dispose();
    outsideEdgeShadow.material.dispose();
    scene.remove(outsideEdgeShadow);
    outsideEdgeShadow = null;
  }

  const width = bounds.max.x - bounds.min.x;
  const depth = bounds.max.z - bounds.min.z;
  const centerX = (bounds.min.x + bounds.max.x) * 0.5;
  const centerZ = (bounds.min.z + bounds.max.z) * 0.5;
  const outerFade = THREE.MathUtils.clamp(Math.max(width, depth) * 0.08, 10, 18);
  const innerFade = THREE.MathUtils.clamp(outerFade * 0.3, 3, 6);

  const geometry = new THREE.PlaneGeometry(
    width + outerFade * 2,
    depth + outerFade * 2,
  );

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
    uniforms: {
      uInnerSize: { value: new THREE.Vector2(width, depth) },
      uOuterSize: { value: new THREE.Vector2(width + outerFade * 2, depth + outerFade * 2) },
      uInnerFade: { value: innerFade },
      uOuterFade: { value: outerFade },
      uMaxOpacity: { value: 0.5 },
      uColor: { value: new THREE.Color(0x000000) },
    },
    vertexShader: `
      varying vec2 vUv;

      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec2 uInnerSize;
      uniform vec2 uOuterSize;
      uniform float uInnerFade;
      uniform float uOuterFade;
      uniform float uMaxOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;

      float rectSdf(vec2 point, vec2 halfSize) {
        vec2 delta = abs(point) - halfSize;
        return length(max(delta, 0.0)) + min(max(delta.x, delta.y), 0.0);
      }

      void main() {
        vec2 localPoint = (vUv - 0.5) * uOuterSize;
        float distanceToEdge = rectSdf(localPoint, uInnerSize * 0.5);
        float alpha = 0.0;

        if (distanceToEdge <= 0.0) {
          alpha = (1.0 - smoothstep(0.0, uInnerFade, -distanceToEdge)) * uMaxOpacity;
        } else {
          alpha = (1.0 - smoothstep(0.0, uOuterFade, distanceToEdge)) * uMaxOpacity;
        }

        if (alpha <= 0.001) {
          discard;
        }

        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  outsideEdgeShadow = new THREE.Mesh(geometry, material);
  outsideEdgeShadow.rotation.x = -Math.PI / 2;
  outsideEdgeShadow.position.set(centerX, bounds.min.y + 0.12, centerZ);
  outsideEdgeShadow.renderOrder = 2;
  outsideEdgeShadow.visible = sceneMode.value === "outside";
  scene.add(outsideEdgeShadow);
}

function loadWall(url, position = [0, 0, 0], scale = 1) {
  loader.load(url, (gltf) => {
    const model = gltf.scene;
    wallUniforms = {
      uTime: { value: 0 },
      uScanSpeed: { value: scanSpeed.value },
      uScanWidth: { value: scanWidth.value },
      uScanInterval: { value: scanInterval.value },
      uScanColor: { value: new THREE.Color(scanColor.value) },
    };

    model.traverse((obj) => {
      if (!obj.isMesh) return;

      const glassMaterial = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(wallColor.value),
        metalness: 0,
        roughness: 0,
        transparent: true,
        opacity: wallOpacity.value,
        transmission: 0.9,
        thickness: 0.5,
        side: THREE.DoubleSide,
      });

      glassMaterial.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = wallUniforms.uTime;
        shader.uniforms.uScanSpeed = wallUniforms.uScanSpeed;
        shader.uniforms.uScanWidth = wallUniforms.uScanWidth;
        shader.uniforms.uScanInterval = wallUniforms.uScanInterval;
        shader.uniforms.uScanColor = wallUniforms.uScanColor;

        shader.vertexShader = shader.vertexShader.replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vWorldPos;",
        );
        shader.vertexShader = shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;",
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <common>",
          "#include <common>\nuniform float uTime;\nuniform float uScanSpeed;\nuniform float uScanWidth;\nuniform float uScanInterval;\nuniform vec3 uScanColor;\nvarying vec3 vWorldPos;",
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          "vec4 diffuseColor = vec4( diffuse, opacity );",
          `vec4 diffuseColor = vec4( diffuse, opacity );
          float scanY = fract(uTime * uScanSpeed + floor(uTime * uScanSpeed) * uScanInterval);
          float band = abs(scanY - (vWorldPos.y + 2.0) * 0.25);
          float scan = smoothstep(uScanWidth, 0.0, band);
          vec3 scanEffect = uScanColor * scan * 2.0;
          diffuseColor.rgb += scanEffect;`,
        );
      };

      obj.material = glassMaterial;
    });

    model.position.set(...position);
    model.scale.setScalar(scale);
    scene.add(model);
  });
}

function animate() {
  animationFrame = requestAnimationFrame(animate);
  const deltaSeconds = Math.min(deviceAnimationClock.getDelta(), 0.05);

  if (wallUniforms) {
    wallUniforms.uTime.value += deltaSeconds;
  }

  if (isSceneTransitionActive.value && sceneTransitionTargetMode.value) {
    sceneTransitionProgress.value = Math.min(
      sceneTransitionProgress.value + ((deltaSeconds * 1000) / sceneTransitionDurationMs.value),
      1,
    );

    const targetMode = sceneTransitionTargetMode.value;
    if (sceneTransitionProgress.value >= 0.5 && !sceneTransitionState.switchApplied) {
      sceneTransitionState.switchApplied = true;
      sceneMode.value = targetMode;
      syncSceneVisibility();
      if (sceneTransitionMode.value !== "push-fade") {
        applySceneModeFrame(targetMode);
      } else if (targetMode === "inside") {
        applyInsideSceneCameraProjection();
      }
    }

    applySceneTransitionFrame();

    if (sceneTransitionProgress.value >= 1) {
      finishSceneTransition();
    }
  }

  forEachSceneDeviceInstance((instance) => {
    const device = onlineDevices.value.find((item) => item.id === instance.deviceId);
    if (device?.actionPaused) {
      setDeviceAnimationPaused(instance, true);
      syncDeviceRouteProgress(instance);
      return;
    }

    if (isRoutePauseActionActive(instance)) {
      setDeviceAnimationPaused(instance, true);
      updateActiveRouteAction(instance, deltaSeconds);
      syncDeviceRouteProgress(instance);
      return;
    }

    setDeviceAnimationPaused(instance, false);
    instance.animationMixer?.update(deltaSeconds);

    if (!instance.pathMotion) {
      return;
    }

    if (updateActiveRouteAction(instance, deltaSeconds)) {
      return;
    }

    const previousProgress = instance.progress;
    const nextProgress = advanceDevicePathProgress(
      instance.progress,
      instance.pathMotion.resolveDeltaProgress(deltaSeconds),
      instance.pathMotion.closed,
    );
    syncRouteActionCycle(instance, previousProgress, nextProgress);
    const reachedActions = queueReachedRouteActions(instance, previousProgress, nextProgress);
    instance.progress = reachedActions.length
      ? reachedActions[0].progress
      : nextProgress;
    startNextRouteAction(instance);

    const sample = instance.pathMotion.sample(instance.progress);
    instance.model.position.copy(sample.position);
    instance.model.lookAt(sample.position.clone().add(sample.tangent));
    syncDeviceRouteProgress(instance);
  });

  if (selectedDeviceId.value === null) {
    deviceFocusTarget.active = false;
    deviceFocusTarget.trackingDeviceId = null;
  }

  if (deviceFocusTarget.active && camera && controls && deviceFocusTarget.trackingDeviceId) {
    const entry = selectedDeviceSceneEntry.value;
    const instance = deviceSceneInstances.get(deviceFocusTarget.trackingDeviceId);

    if (entry && instance) {
      const focusTarget = resolveDeviceCameraFocusTarget({
        position: entry.position,
        currentPosition: instance.model.position.toArray(),
        scale: entry.scale,
        focusTarget: entry.focusTarget,
      });

      deviceFocusTarget.target.set(...focusTarget);
    }

    controls.target.lerp(deviceFocusTarget.target, 0.1);
  }

  controls?.update();
  syncCurrentCameraSnapshot();
  syncSelectedDeviceHudPosition();

  if (effectComposer) {
    effectComposer.render();
  } else {
    renderer.render(scene, camera);
  }
  labelRenderer?.render(scene, camera);
}

function resizeScene() {
  if (!sceneRoot.value || !renderer || !camera) return;
  const { clientWidth, clientHeight } = sceneRoot.value;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  syncRendererSize(clientWidth, clientHeight);
  outlinePass?.setSize(clientWidth, clientHeight);
  labelRenderer?.setSize(clientWidth, clientHeight);
}

function disposeScene() {
  cancelAnimationFrame(animationFrame);
  window.removeEventListener("resize", resizeScene);
  window.removeEventListener("keydown", handlePanelShortcut);
  appShell.value?.removeEventListener("pointerdown", handleScenePointerDown, pathRecordingPointerOptions);
  renderer?.domElement?.removeEventListener("pointermove", handlePointerMove);
  renderer?.domElement?.removeEventListener("pointerleave", handlePointerLeave);
  updateSceneCursor("");
  controls?.dispose();
  interactiveBuildings.clear();
  clearDeviceSceneInstances();
  clearPathRecordingPreview();
  setSelectedDeviceScreenPosition(null);
  setSelectedDeviceFocusFrame(null);
  hoveredBuildingId.value = null;
  clearHoveredOutlineObjects();
  scene?.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry?.dispose();
    if (Array.isArray(object.material)) {
      object.material.forEach((material) => material.dispose());
    } else {
      object.material?.dispose();
    }
  });
  outlinePass?.dispose?.();
  effectComposer?.dispose();
  labelRenderer?.domElement?.remove();
  renderer?.dispose();
  renderer?.domElement?.remove();
}

watch(exposure, (value) => {
  if (renderer) renderer.toneMappingExposure = value;
});

watch([cameraFov, cameraNear, cameraFar], () => {
  if (!camera) return;
  camera.fov = cameraFov.value;
  camera.near = cameraNear.value;
  camera.far = cameraFar.value;
  camera.updateProjectionMatrix();
});

watch([
  outsideRobotScaleMultiplier,
  outsideDogScaleMultiplier,
  outsideUavScaleMultiplier,
  insideRobotScaleMultiplier,
], () => {
  applyDeviceScaleMultiplier();
});

watch(sceneMode, () => {
  syncSceneVisibility();
  clearSelectedDevice();
});

watch([wallColor, wallOpacity], () => {
  if (!scene) return;
  scene.traverse((object) => {
    if (!object.isMesh || !object.material?.isMeshPhysicalMaterial) return;
    object.material.color.set(wallColor.value);
    object.material.opacity = wallOpacity.value;
  });
});

watch([scanColor, scanSpeed, scanWidth, scanInterval], () => {
  if (!wallUniforms) return;
  wallUniforms.uScanColor.value.set(scanColor.value);
  wallUniforms.uScanSpeed.value = scanSpeed.value;
  wallUniforms.uScanWidth.value = scanWidth.value;
  wallUniforms.uScanInterval.value = scanInterval.value;
});

watch(
  [outlineVisibleEdgeColor, outlineHiddenEdgeColor, outlineEdgeGlow, outlineEdgeThickness, outlineEdgeStrength, outlinePulsePeriod],
  () => {
    if (!outlinePass) return;

    outlinePass.visibleEdgeColor.set(outlineVisibleEdgeColor.value);
    outlinePass.hiddenEdgeColor.set(outlineHiddenEdgeColor.value);
    outlinePass.edgeGlow = outlineEdgeGlow.value;
    outlinePass.edgeThickness = outlineEdgeThickness.value;
    outlinePass.edgeStrength = outlineEdgeStrength.value;
    outlinePass.pulsePeriod = outlinePulsePeriod.value;
  },
);

watch(selectedDeviceId, () => {
  if (recordedPathPoints.value.length) {
    clearRecordedPath();
  }
  syncSelectedDeviceRoute();
});

watch(deviceSceneEntries, (entries) => {
  if (!scene) return;
  syncDeviceSceneInstances(entries);
}, { deep: true });

watch(onlineDevices, () => {
  syncInsideRobotOnlineState();
});

watch(selectedDeviceSceneEntry, (entry) => {
  if (selectedDeviceId.value === INSIDE_ROBOT_DEVICE_ID) {
    deviceFocusTarget.active = false;
    deviceFocusTarget.trackingDeviceId = null;
    return;
  }

  if (!entry) {
    pauseDeviceLookAt();
    return;
  }
  if (isRecordingPath.value) {
    pauseDeviceLookAt();
    return;
  }
  focusSelectedDevice(entry);
});

onMounted(async () => {
  await nextTick();
  await loadControlPanelSettings();
  initScene();
});

onBeforeUnmount(disposeScene);
</script>

<template>
  <div
    ref="appShell"
    class="app-shell"
  >
    <div
      ref="sceneRoot"
      class="scene-root"
    />
    <DashboardHud
      :show-business-panels="showBusinessPanels"
      :show-device-hud="true"
      :scene-mode="sceneMode"
      :scene-transitioning="isSceneTransitionActive"
      @scene-change="handleHudSceneChange"
      @device-locate="handleHudDeviceLocate"
    />

    <button
      class="logout-chip"
      type="button"
      @click="$emit('logout')"
    >
      退出登录
    </button>

    <button
      v-if="sceneMode === 'inside'"
      class="return-campus-chip"
      type="button"
      @click="returnToOutsideScene"
    >
      返回园区
    </button>

    <div
      v-show="showCameraSnapshotPanel"
      class="camera-snapshot-panel"
    >
      <div class="camera-snapshot-panel__header">
        <span>当前相机参数</span>
        <strong>F4</strong>
      </div>
      <div class="camera-snapshot-panel__group">
        <div class="camera-snapshot-panel__label">
          当前位置
        </div>
        <div class="camera-snapshot-panel__row">
          <span>X</span>
          <code>{{ currentCameraPos[0] }}</code>
        </div>
        <div class="camera-snapshot-panel__row">
          <span>Y</span>
          <code>{{ currentCameraPos[1] }}</code>
        </div>
        <div class="camera-snapshot-panel__row">
          <span>Z</span>
          <code>{{ currentCameraPos[2] }}</code>
        </div>
      </div>
      <div class="camera-snapshot-panel__group">
        <div class="camera-snapshot-panel__label">
          目标点
        </div>
        <div class="camera-snapshot-panel__row">
          <span>X</span>
          <code>{{ currentCameraTarget[0] }}</code>
        </div>
        <div class="camera-snapshot-panel__row">
          <span>Y</span>
          <code>{{ currentCameraTarget[1] }}</code>
        </div>
        <div class="camera-snapshot-panel__row">
          <span>Z</span>
          <code>{{ currentCameraTarget[2] }}</code>
        </div>
      </div>
    </div>

    <div
      class="scene-transition-overlay"
      :class="`scene-transition-overlay--${sceneTransitionMode}`"
      :style="sceneTransitionOverlayStyle"
    />

    <div
      v-show="showRouteRecorderPanel"
      class="route-recorder-panel"
    >
      <div class="route-recorder-panel__header">
        <span>路线记录</span>
        <strong>{{ selectedDevice?.name ?? "未选择设备" }}</strong>
      </div>
      <p>{{ routeRecordMessage }}</p>
      <div class="route-recorder-panel__meta">
        已记录 {{ recordedPathPoints.length }} 个点
      </div>
      <label class="route-recorder-panel__switch">
        <input
          type="checkbox"
          :checked="isRecordedPathClosed"
          @change="toggleRecordedPathClosed"
        >
        <span>循环路径</span>
      </label>
      <label class="route-recorder-panel__switch">
        <input
          type="checkbox"
          :checked="isRecordedPathActionEnabled"
          @change="toggleRecordedPathActionEnabled"
        >
        <span>动作选项</span>
      </label>
      <button
        v-if="isRecordedPathActionEnabled"
        class="route-recorder-panel__action-entry"
        type="button"
        :disabled="!recordedPathPoints.length"
        @click="openRouteActionDialogForPoint(recordedPathPoints.length - 1)"
      >
        已录入 {{ recordedPathActionCount }} 个动作
      </button>
      <div class="route-recorder-panel__actions">
        <button
          class="primary"
          :class="{ 'is-active': isRecordingPath }"
          type="button"
          @click="togglePathRecording"
        >
          {{ isRecordingPath ? "结束记录" : "开始记录" }}
        </button>
        <button
          type="button"
          :disabled="!recordedPathPoints.length"
          @click="undoRecordedPath"
        >
          撤销
        </button>
        <button
          type="button"
          :disabled="!recordedPathPoints.length"
          @click="clearRecordedPath"
        >
          清空
        </button>
        <button
          type="button"
          :disabled="!selectedDevice?.scene?.path"
          @click="openRouteEditorDialog"
        >
          编辑路线动作
        </button>
        <button
          type="button"
          :disabled="!canConfirmRecordedPath || !selectedDevice"
          @click="runRecordedPathPreview"
        >
          试运行
        </button>
        <button
          class="confirm"
          type="button"
          :disabled="!canConfirmRecordedPath || !selectedDevice"
          @click="confirmRecordedPath"
        >
          确认保存
        </button>
      </div>
    </div>

    <div
      v-if="showRouteEditorDialog"
      class="route-editor-dialog"
      role="dialog"
      aria-modal="true"
      aria-label="编辑当前机器人路线与动作"
      @click.stop
      @pointerdown.stop
    >
      <div class="route-editor-dialog__panel">
        <div class="route-editor-dialog__header">
          <strong>编辑路线动作</strong>
          <button
            type="button"
            @click="closeRouteEditorDialog"
          >
            关闭
          </button>
        </div>

        <div class="route-editor-dialog__body">
          <aside class="route-editor-dialog__points">
            <div class="route-editor-dialog__section-title">
              点位
            </div>
            <button
              v-for="(point, pointIndex) in recordedPathPoints"
              :key="`route-point-${pointIndex}`"
              type="button"
              class="route-editor-dialog__point-option"
              :class="{ 'is-active': routeEditorPointIndex === pointIndex }"
              @click="selectRouteEditorPoint(pointIndex)"
            >
              <strong>第 {{ pointIndex + 1 }} 点</strong>
              <span>{{ point[0] }}, {{ point[1] }}, {{ point[2] }}</span>
            </button>
          </aside>

          <section
            v-if="routeEditorPoint"
            class="route-editor-dialog__detail"
          >
            <div class="route-editor-dialog__detail-head">
              <div>
                <div class="route-editor-dialog__section-title">
                  当前点位
                </div>
                <strong>第 {{ routeEditorPointIndex + 1 }} 点</strong>
              </div>
              <label class="route-recorder-panel__switch">
                <input
                  type="checkbox"
                  :checked="isRecordedPathClosed"
                  @change="toggleRecordedPathClosed"
                >
                <span>循环路径</span>
              </label>
            </div>

            <div class="route-editor-dialog__coords">
              <label @click="selectRouteEditorPoint(routeEditorPointIndex)">
                <span>X</span>
                <input
                  type="number"
                  step="0.001"
                  :value="routeEditorPoint[0]"
                  @input="updateRecordedPathPointCoordinate(routeEditorPointIndex, 0, $event.target.value)"
                >
              </label>
              <label @click="selectRouteEditorPoint(routeEditorPointIndex)">
                <span>Y</span>
                <input
                  type="number"
                  step="0.001"
                  :value="routeEditorPoint[1]"
                  @input="updateRecordedPathPointCoordinate(routeEditorPointIndex, 1, $event.target.value)"
                >
              </label>
              <label @click="selectRouteEditorPoint(routeEditorPointIndex)">
                <span>Z</span>
                <input
                  type="number"
                  step="0.001"
                  :value="routeEditorPoint[2]"
                  @input="updateRecordedPathPointCoordinate(routeEditorPointIndex, 2, $event.target.value)"
                >
              </label>
            </div>

            <div class="route-editor-dialog__detail-actions">
              <button
                type="button"
                :disabled="recordedPathPoints.length <= 2"
                @click="removeRecordedPathPoint(routeEditorPointIndex)"
              >
                删除点位
              </button>
            </div>

            <div class="route-editor-dialog__action-list">
              <div class="route-editor-dialog__action-head">
                <div class="route-editor-dialog__section-title">
                  动作列表
                </div>
                <div class="route-editor-dialog__action-add">
                  <button
                    type="button"
                    @click="addRouteEditorPointAction('turn')"
                  >
                    新增转向
                  </button>
                  <button
                    type="button"
                    @click="addRouteEditorPointAction('pause')"
                  >
                    新增暂停
                  </button>
                </div>
              </div>
              <p v-if="!routeEditorPointActions.length">
                暂无动作
              </p>
              <div
                v-for="({ action, index }) in routeEditorPointActions"
                :key="`route-editor-action-${index}`"
                class="route-editor-dialog__action-item"
              >
                <select
                  :value="action.type"
                  aria-label="动作类型"
                  @change="updateRouteEditorPointActionType(index, $event.target.value)"
                >
                  <option value="turn">
                    转向
                  </option>
                  <option value="pause">
                    暂停
                  </option>
                </select>
                <label>
                  <span>{{ action.type === 'pause' ? '暂停秒数' : '转向角度' }}</span>
                  <input
                    type="number"
                    :step="action.type === 'pause' ? 0.1 : 1"
                    :min="action.type === 'pause' ? 0.1 : undefined"
                    :value="action.type === 'pause' ? action.durationSeconds : action.angle"
                    @input="updateRouteEditorPointActionValue(index, $event.target.value)"
                  >
                </label>
                <button
                  type="button"
                  @click="removeRouteEditorPointAction(index)"
                >
                  删除
                </button>
              </div>
            </div>
          </section>
        </div>

        <div class="route-editor-dialog__footer">
          <button
            type="button"
            @click="runRecordedPathPreview"
          >
            试运行
          </button>
          <button
            class="confirm"
            type="button"
            :disabled="!canConfirmRecordedPath"
            @click="saveEditedRoute"
          >
            保存路线动作
          </button>
        </div>
      </div>
    </div>

    <div
      v-if="showRouteActionDialog"
      class="route-action-dialog"
      role="dialog"
      aria-modal="true"
      aria-label="机器人动作"
      @click.stop
      @pointerdown.stop
    >
      <div class="route-action-dialog__panel">
        <div class="route-action-dialog__header">
          <strong>机器人动作</strong>
          <button
            type="button"
            aria-label="关闭动作弹窗"
            @click="closeRouteActionDialog"
          >
            关闭
          </button>
        </div>

        <div class="route-action-dialog__body">
          <div class="route-action-dialog__point">
            第 {{ routeActionDraft.pointIndex + 1 }} 点
          </div>

          <label class="route-action-dialog__field">
            <span>动作类型</span>
            <select v-model="routeActionDraft.type">
              <option value="turn">转向</option>
              <option value="pause">暂停</option>
            </select>
          </label>

          <label
            v-if="routeActionDraft.type === 'turn'"
            class="route-action-dialog__field"
          >
            <span>转向角度</span>
            <input
              v-model.number="routeActionDraft.angle"
              type="number"
              step="1"
            >
          </label>

          <label
            v-else
            class="route-action-dialog__field"
          >
            <span>暂停秒数</span>
            <input
              v-model.number="routeActionDraft.durationSeconds"
              type="number"
              min="0.1"
              step="0.1"
            >
          </label>

          <button
            class="route-action-dialog__add"
            type="button"
            :disabled="!recordedPathPoints.length"
            @click="addRecordedPathAction"
          >
            添加动作
          </button>

          <div class="route-action-dialog__list">
            <p v-if="!activePointRecordedPathActions.length">
              暂无动作
            </p>
            <div
              v-for="({ action }, index) in activePointRecordedPathActions"
              :key="`${action.type}-${action.pointIndex}-${index}`"
              class="route-action-dialog__item"
            >
              <span>{{ formatRecordedPathAction(action) }}</span>
              <button
                type="button"
                @click="removeRecordedPathAction(index)"
              >
                删除
              </button>
            </div>
          </div>

          <label class="route-action-dialog__json">
            <span>动作 JSON</span>
            <textarea
              v-model="routeActionJsonText"
              rows="5"
              spellcheck="false"
            />
          </label>

          <div class="route-action-dialog__json-actions">
            <button
              type="button"
              @click="copyActivePointRouteActionsJson"
            >
              复制为 JSON
            </button>
            <button
              type="button"
              @click="pasteActivePointRouteActionsJson"
            >
              粘贴 JSON
            </button>
          </div>
        </div>
      </div>
    </div>

    <div
      v-show="showModelControls"
      class="control-panel"
    >
      <div class="control-panel__header">
        <span>模型参数</span>
        <strong>F2</strong>
      </div>

      <div class="control-tabs">
        <button
          v-for="tab in CONTROL_PANEL_TABS"
          :key="tab.id"
          type="button"
          :class="{ 'is-active': activeControlPanelTab === tab.id }"
          @click="activeControlPanelTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="control-panel__body">
        <section
          v-show="activeControlPanelTab === 'camera'"
          class="control-panel__section"
        >
          <h3>相机参数</h3>
          <div class="sub-label">
            位置
          </div>
          <div class="axis-row">
            <div class="axis-field">
              <label>X</label>
              <input
                type="number"
                :value="currentCameraPos[0]"
                @input="updateCameraVector('position', 0, $event.target.value)"
              >
            </div>
            <div class="axis-field">
              <label>Y</label>
              <input
                type="number"
                :value="currentCameraPos[1]"
                @input="updateCameraVector('position', 1, $event.target.value)"
              >
            </div>
            <div class="axis-field">
              <label>Z</label>
              <input
                type="number"
                :value="currentCameraPos[2]"
                @input="updateCameraVector('position', 2, $event.target.value)"
              >
            </div>
          </div>

          <div class="sub-label">
            目标点
          </div>
          <div class="axis-row">
            <div class="axis-field">
              <label>X</label>
              <input
                type="number"
                step="0.01"
                :value="currentCameraTarget[0]"
                @input="updateCameraVector('target', 0, $event.target.value)"
              >
            </div>
            <div class="axis-field">
              <label>Y</label>
              <input
                type="number"
                step="0.01"
                :value="currentCameraTarget[1]"
                @input="updateCameraVector('target', 1, $event.target.value)"
              >
            </div>
            <div class="axis-field">
              <label>Z</label>
              <input
                type="number"
                step="0.01"
                :value="currentCameraTarget[2]"
                @input="updateCameraVector('target', 2, $event.target.value)"
              >
            </div>
          </div>

          <div class="control-field">
            <label>FOV: {{ cameraFov }}°</label>
            <input
              v-model.number="cameraFov"
              type="range"
              min="20"
              max="120"
              step="1"
            >
          </div>
          <div class="control-field">
            <label>近裁剪: {{ cameraNearLabel }}</label>
            <input
              v-model.number="cameraNear"
              type="range"
              min="0.1"
              max="10"
              step="0.1"
            >
          </div>
          <div class="control-field">
            <label>远裁剪: {{ cameraFar }}</label>
            <input
              v-model.number="cameraFar"
              type="range"
              min="100"
              max="5000"
              step="10"
            >
          </div>

          <div class="button-row control-panel__inline-actions">
            <button
              type="button"
              class="primary"
              @click="saveCameraView"
            >
              取当前视角
            </button>
            <button
              type="button"
              @click="resetCamera"
            >
              应用视角
            </button>
          </div>
        </section>

        <section
          v-show="activeControlPanelTab === 'device'"
          class="control-panel__section"
        >
          <h3>设备模型</h3>
          <div class="control-field">
            <label>外景机器人倍率: {{ outsideRobotScaleMultiplierLabel }}</label>
            <input
              v-model.number="outsideRobotScaleMultiplier"
              type="range"
              min="0.2"
              max="10"
              step="0.05"
            >
          </div>
          <div class="control-field">
            <label>外景机器狗倍率: {{ outsideDogScaleMultiplierLabel }}</label>
            <input
              v-model.number="outsideDogScaleMultiplier"
              type="range"
              min="0.2"
              max="10"
              step="0.05"
            >
          </div>
          <div class="control-field">
            <label>外景无人机倍率: {{ outsideUavScaleMultiplierLabel }}</label>
            <input
              v-model.number="outsideUavScaleMultiplier"
              type="range"
              min="0.2"
              max="10"
              step="0.05"
            >
          </div>
          <div class="control-field">
            <label>监室机器人倍率: {{ insideRobotScaleMultiplierLabel }}</label>
            <input
              v-model.number="insideRobotScaleMultiplier"
              type="range"
              min="0.2"
              max="10"
              step="0.05"
            >
          </div>
        </section>

        <section
          v-show="activeControlPanelTab === 'material'"
          class="control-panel__section"
        >
          <h3>玻璃材质</h3>
          <div class="control-field">
            <label>透明度: {{ wallOpacityLabel }}</label>
            <input
              v-model.number="wallOpacity"
              type="range"
              min="0"
              max="1"
              step="0.1"
            >
          </div>
          <div class="color-field">
            <label>颜色:</label>
            <input
              v-model="wallColor"
              type="color"
            >
          </div>

          <h3>扫描光</h3>
          <div class="control-field">
            <label>速度: {{ scanSpeedLabel }}</label>
            <input
              v-model.number="scanSpeed"
              type="range"
              min="0.01"
              max="1"
              step="0.01"
            >
          </div>
          <div class="control-field">
            <label>宽度: {{ scanWidthLabel }}</label>
            <input
              v-model.number="scanWidth"
              type="range"
              min="0.01"
              max="0.5"
              step="0.01"
            >
          </div>
          <div class="control-field">
            <label>间隔: {{ scanIntervalLabel }}s</label>
            <input
              v-model.number="scanInterval"
              type="range"
              min="0.5"
              max="5"
              step="0.1"
            >
          </div>
          <div class="color-field">
            <label>颜色:</label>
            <input
              v-model="scanColor"
              type="color"
            >
          </div>

          <h3>曝光度</h3>
          <div class="control-field">
            <label>曝光: {{ exposureLabel }}</label>
            <input
              v-model.number="exposure"
              type="range"
              min="0"
              max="3"
              step="0.01"
            >
          </div>
        </section>

        <section
          v-show="activeControlPanelTab === 'transition'"
          class="control-panel__section"
        >
          <h3>场景切换动画</h3>
          <div class="control-field">
            <label>动画模式</label>
            <select v-model="sceneTransitionMode">
              <option
                v-for="mode in SCENE_TRANSITION_MODES"
                :key="mode"
                :value="mode"
              >
                {{ mode }}
              </option>
            </select>
          </div>
          <div class="control-field">
            <label>总时长: {{ sceneTransitionDurationLabel }}ms</label>
            <input
              v-model.number="sceneTransitionDurationMs"
              type="range"
              min="300"
              max="2500"
              step="50"
            >
          </div>
          <div class="control-field">
            <label>暗场强度: {{ sceneTransitionOverlayIntensityLabel }}</label>
            <input
              v-model.number="sceneTransitionOverlayIntensity"
              type="range"
              min="0"
              max="1"
              step="0.01"
            >
          </div>
          <div class="control-field">
            <label>平滑曲线: {{ sceneTransitionEasePowerLabel }}</label>
            <input
              v-model.number="sceneTransitionEasePower"
              type="range"
              min="0.5"
              max="4"
              step="0.1"
            >
          </div>
          <div class="control-field">
            <label>推进距离: {{ sceneTransitionPushDistanceLabel }}</label>
            <input
              v-model.number="sceneTransitionPushDistance"
              type="range"
              min="0"
              max="30"
              step="0.5"
            >
          </div>
          <div class="control-field">
            <label>推进高度: {{ sceneTransitionPushHeightLabel }}</label>
            <input
              v-model.number="sceneTransitionPushHeight"
              type="range"
              min="0"
              max="20"
              step="0.5"
            >
          </div>
          <div class="control-field">
            <label>扫描宽度: {{ sceneTransitionScanWidthLabel }}</label>
            <input
              v-model.number="sceneTransitionScanWidth"
              type="range"
              min="0.02"
              max="0.45"
              step="0.01"
            >
          </div>
          <div class="control-field">
            <label>扫描速度: {{ sceneTransitionScanSpeedLabel }}</label>
            <input
              v-model.number="sceneTransitionScanSpeed"
              type="range"
              min="0.2"
              max="3"
              step="0.05"
            >
          </div>
        </section>

        <section
          v-show="activeControlPanelTab === 'outline'"
          class="control-panel__section"
        >
          <h3>悬浮描边</h3>
          <div class="color-field">
            <label>可见边缘:</label>
            <input
              v-model="outlineVisibleEdgeColor"
              type="color"
            >
          </div>
          <div class="color-field">
            <label>遮挡边缘:</label>
            <input
              v-model="outlineHiddenEdgeColor"
              type="color"
            >
          </div>
          <div class="control-field">
            <label>发光强度: {{ outlineEdgeGlowLabel }}</label>
            <input
              v-model.number="outlineEdgeGlow"
              type="range"
              min="0"
              max="5"
              step="0.1"
            >
          </div>
          <div class="control-field">
            <label>边缘厚度: {{ outlineEdgeThicknessLabel }}</label>
            <input
              v-model.number="outlineEdgeThickness"
              type="range"
              min="1"
              max="5"
              step="0.1"
            >
          </div>
          <div class="control-field">
            <label>边缘强度: {{ outlineEdgeStrengthLabel }}</label>
            <input
              v-model.number="outlineEdgeStrength"
              type="range"
              min="1"
              max="10"
              step="0.1"
            >
          </div>
          <div class="control-field">
            <label>脉冲周期: {{ outlinePulsePeriodLabel }}</label>
            <input
              v-model.number="outlinePulsePeriod"
              type="range"
              min="0"
              max="200"
              step="1"
            >
          </div>
        </section>
      </div>

      <div class="control-panel__footer">
        <p>{{ controlPanelSaveStatus }}</p>
        <div class="button-row control-panel__actions">
          <button
            type="button"
            class="primary"
            :disabled="isSavingControlPanelSettings"
            @click="saveControlPanelCategory(activeControlPanelTab)"
          >
            保存{{ activeControlPanelTabLabel }}
          </button>
          <button
            type="button"
            :disabled="isSavingControlPanelSettings"
            @click="resetControlPanelCategory(activeControlPanelTab)"
          >
            重置{{ activeControlPanelTabLabel }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  --dashboard-center-inset: min(22vw, 410px);
  --dashboard-side-width: max(330px, min(21vw, 390px));
  --dashboard-title-height: 73px;
  --dashboard-title-width: 1600px;
  --dashboard-title-font-size: clamp(21px, 1.95vw, 32px);
  --floating-panel-left: 24px;
  --floating-panel-top: 20px;
  --screen-gutter: 24px;
  --chip-height: 38px;
  --chip-padding-x: 16px;
  --chip-font-size: 13px;
  --control-panel-gutter: 20px;
  --control-panel-width: 300px;
  --control-panel-padding: 12px;
  --control-panel-font-size: 11px;
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

.scene-root {
  position: relative;
  width: 100%;
  height: 100%;
}

.scene-root :deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}

.scene-transition-overlay {
  position: absolute;
  inset: 0;
  z-index: 24;
  pointer-events: none;
  opacity: 0;
  background:
    radial-gradient(circle at 50% 50%, rgb(32 112 255 / 8%), transparent 42%),
    linear-gradient(180deg, rgb(1 8 17 / 88%), rgb(1 8 17 / 92%));
  transition: opacity 80ms linear;
}

.scene-transition-overlay--fade {
  background: linear-gradient(180deg, rgb(1 8 17 / 92%), rgb(1 8 17 / 94%));
}

.scene-transition-overlay--push-fade {
  background:
    radial-gradient(circle at 50% 45%, rgb(41 151 255 / 16%), transparent 38%),
    linear-gradient(180deg, rgb(1 8 17 / 88%), rgb(1 8 17 / 94%));
}

.scene-transition-overlay--scan {
  background:
    linear-gradient(
      90deg,
      transparent 0%,
      transparent calc(var(--transition-scan-position) - (var(--transition-scan-width) * 50%)),
      rgb(44 168 255 / 45%) var(--transition-scan-position),
      transparent calc(var(--transition-scan-position) + (var(--transition-scan-width) * 50%)),
      transparent 100%
    ),
    linear-gradient(180deg, rgb(1 8 17 / 84%), rgb(1 8 17 / 90%));
  box-shadow:
    inset 0 0 80px rgb(0 136 255 / 10%),
    inset 0 0 180px rgb(0 0 0 / 42%);
}

.logout-chip {
  position: absolute;
  top: var(--floating-panel-top);
  right: var(--screen-gutter);
  z-index: 30;
  min-height: var(--chip-height);
  padding: 0 var(--chip-padding-x);
  border: 1px solid rgb(117 191 255 / 32%);
  border-radius: 999px;
  color: #dff5ff;
  background: linear-gradient(180deg, rgb(4 20 39 / 88%), rgb(5 15 30 / 72%));
  box-shadow:
    inset 0 0 16px rgb(55 178 255 / 14%),
    0 0 18px rgb(0 0 0 / 18%);
  font-size: 13px;
  letter-spacing: 0.08em;
  cursor: pointer;
  backdrop-filter: blur(10px);
}

.logout-chip:hover {
  border-color: rgb(117 214 255 / 60%);
  color: #ffffff;
}

.return-campus-chip {
  position: absolute;
  top: var(--floating-panel-top);
  left: var(--screen-gutter);
  z-index: 30;
  min-height: var(--chip-height);
  padding: 0 var(--chip-padding-x);
  border: 1px solid rgb(117 191 255 / 32%);
  border-radius: 999px;
  color: #dff5ff;
  background: linear-gradient(180deg, rgb(4 20 39 / 88%), rgb(5 15 30 / 72%));
  box-shadow:
    inset 0 0 16px rgb(55 178 255 / 14%),
    0 0 18px rgb(0 0 0 / 18%);
  font-size: 13px;
  letter-spacing: 0.08em;
  cursor: pointer;
  backdrop-filter: blur(10px);
}

.return-campus-chip:hover {
  border-color: rgb(117 214 255 / 60%);
  color: #ffffff;
}

.camera-snapshot-panel {
  position: absolute;
  top: var(--floating-panel-top);
  left: var(--floating-panel-left);
  z-index: 29;
  width: 210px;
  padding: 14px;
  border: 1px solid rgb(40 168 255 / 34%);
  border-radius: 16px;
  color: #e5f8ff;
  background:
    linear-gradient(135deg, rgb(7 26 46 / 88%), rgb(5 14 27 / 78%)),
    radial-gradient(circle at 20% 0%, rgb(28 158 255 / 24%), transparent 42%);
  box-shadow:
    inset 0 0 24px rgb(28 158 255 / 10%),
    0 18px 42px rgb(0 0 0 / 28%);
  backdrop-filter: blur(12px);
}

.camera-snapshot-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  font-size: 13px;
  letter-spacing: 0.06em;
}

.camera-snapshot-panel__header strong {
  color: #8fe3ff;
  font-weight: 600;
}

.camera-snapshot-panel__group + .camera-snapshot-panel__group {
  margin-top: 12px;
}

.camera-snapshot-panel__label {
  margin-bottom: 6px;
  color: rgb(143 227 255 / 78%);
  font-size: 12px;
}

.camera-snapshot-panel__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 4px;
  font-size: 12px;
}

.camera-snapshot-panel__row code {
  color: #ffffff;
  font-family: Consolas, "Courier New", monospace;
  font-size: 12px;
}

.route-recorder-panel {
  position: absolute;
  top: var(--floating-panel-top);
  left: var(--floating-panel-left);
  z-index: 30;
  width: 286px;
  padding: 14px;
  border: 1px solid rgb(40 168 255 / 34%);
  border-radius: 16px;
  color: #e5f8ff;
  background:
    linear-gradient(135deg, rgb(7 26 46 / 88%), rgb(5 14 27 / 78%)),
    radial-gradient(circle at 20% 0%, rgb(28 158 255 / 24%), transparent 42%);
  box-shadow:
    inset 0 0 24px rgb(28 158 255 / 10%),
    0 18px 42px rgb(0 0 0 / 28%);
  backdrop-filter: blur(12px);
}

.route-recorder-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  letter-spacing: 0.06em;
}

.route-recorder-panel__header strong {
  overflow: hidden;
  max-width: 150px;
  color: #8fe3ff;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.route-recorder-panel p {
  margin: 10px 0 8px;
  color: rgb(229 248 255 / 74%);
  font-size: 12px;
  line-height: 1.45;
}

.route-recorder-panel__meta {
  margin-bottom: 10px;
  color: rgb(143 227 255 / 78%);
  font-size: 12px;
}

.route-recorder-panel__switch {
  display: flex;
  align-items: center;
  gap: 8px;
  width: max-content;
  margin-bottom: 10px;
  color: rgb(229 248 255 / 82%);
  font-size: 12px;
  cursor: pointer;
}

.route-recorder-panel__switch input {
  width: 14px;
  height: 14px;
  accent-color: #1597ff;
}

.route-recorder-panel__action-entry {
  width: 100%;
  margin: 0 0 10px;
}

.route-recorder-panel__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.route-recorder-panel button {
  min-height: 32px;
  border: 1px solid rgb(117 191 255 / 22%);
  border-radius: 999px;
  color: #dff5ff;
  background: rgb(9 30 52 / 76%);
  font-size: 12px;
  cursor: pointer;
}

.route-recorder-panel button:hover:not(:disabled) {
  border-color: rgb(103 210 255 / 62%);
  color: #ffffff;
}

.route-recorder-panel button:disabled {
  cursor: not-allowed;
  opacity: 0.42;
}

.route-recorder-panel .primary {
  background: linear-gradient(135deg, rgb(16 92 152 / 86%), rgb(12 57 99 / 86%));
}

.route-recorder-panel .primary.is-active,
.route-recorder-panel .confirm:not(:disabled) {
  border-color: rgb(65 196 255 / 78%);
  color: #ffffff;
  background: linear-gradient(135deg, rgb(20 154 255 / 88%), rgb(16 92 152 / 82%));
  box-shadow: 0 0 18px rgb(21 151 255 / 22%);
}

.route-editor-dialog {
  position: absolute;
  inset: 0;
  z-index: 33;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgb(1 8 17 / 42%);
  backdrop-filter: blur(3px);
}

.route-editor-dialog__panel {
  width: min(760px, calc(100vw - 32px));
  max-height: calc(100vh - 40px);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  border: 1px solid rgb(65 196 255 / 42%);
  border-radius: 8px;
  color: #e5f8ff;
  background:
    linear-gradient(135deg, rgb(7 26 46 / 96%), rgb(5 14 27 / 92%)),
    radial-gradient(circle at 18% 0%, rgb(28 158 255 / 18%), transparent 44%);
  box-shadow:
    inset 0 0 24px rgb(28 158 255 / 10%),
    0 22px 58px rgb(0 0 0 / 36%);
}

.route-editor-dialog__header,
.route-editor-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px;
  border-bottom: 1px solid rgb(117 191 255 / 18%);
}

.route-editor-dialog__footer {
  justify-content: flex-end;
  border-top: 1px solid rgb(117 191 255 / 18%);
  border-bottom: 0;
}

.route-editor-dialog__header strong {
  color: #8fe3ff;
  font-size: 14px;
  font-weight: 600;
}

.route-editor-dialog button {
  min-height: 30px;
  padding: 0 12px;
  border: 1px solid rgb(117 191 255 / 22%);
  border-radius: 4px;
  color: #dff5ff;
  background: rgb(9 30 52 / 76%);
  font-size: 12px;
  cursor: pointer;
}

.route-editor-dialog button:hover:not(:disabled) {
  border-color: rgb(103 210 255 / 62%);
  color: #ffffff;
}

.route-editor-dialog button:disabled {
  cursor: not-allowed;
  opacity: 0.42;
}

.route-editor-dialog .confirm:not(:disabled) {
  border-color: rgb(65 196 255 / 78%);
  color: #ffffff;
  background: linear-gradient(135deg, rgb(20 154 255 / 88%), rgb(16 92 152 / 82%));
}

.route-editor-dialog__body {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 14px;
  min-height: 0;
  padding: 14px;
  overflow: hidden;
}

.route-editor-dialog__points {
  display: grid;
  align-content: start;
  gap: 8px;
  min-height: 0;
  overflow-y: auto;
}

.route-editor-dialog__section-title {
  color: rgb(143 227 255 / 82%);
  font-size: 12px;
  letter-spacing: 0.04em;
}

.route-editor-dialog__point-option {
  display: grid;
  gap: 4px;
  justify-items: start;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid rgb(117 191 255 / 16%);
  border-radius: 6px;
  text-align: left;
  background: rgb(9 30 52 / 54%);
}

.route-editor-dialog__point-option.is-active {
  border-color: rgb(86 216 255 / 72%);
  background: rgb(17 57 92 / 82%);
}

.route-editor-dialog__point-option strong {
  color: #8fe3ff;
  font-size: 13px;
}

.route-editor-dialog__point-option span {
  color: rgb(229 248 255 / 72%);
  font-size: 12px;
}

.route-editor-dialog__detail {
  display: grid;
  grid-template-rows: auto auto auto minmax(0, 1fr);
  gap: 12px;
  min-height: 0;
  padding: 12px;
  border: 1px solid rgb(117 191 255 / 16%);
  border-radius: 6px;
  background: rgb(9 30 52 / 54%);
}

.route-editor-dialog__detail-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.route-editor-dialog__detail-head strong {
  color: #8fe3ff;
  font-size: 14px;
}

.route-editor-dialog__coords {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.route-editor-dialog__coords label {
  min-width: 0;
  color: rgb(229 248 255 / 82%);
  font-size: 12px;
}

.route-editor-dialog__coords span {
  display: block;
  margin-bottom: 4px;
  color: rgb(143 227 255 / 82%);
}

.route-editor-dialog__coords input {
  width: 100%;
  min-height: 30px;
  padding: 4px 6px;
  border: 1px solid rgb(117 191 255 / 24%);
  border-radius: 4px;
  color: #ffffff;
  background: rgb(4 20 39 / 86%);
  font-size: 12px;
}

.route-editor-dialog__detail-actions {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.route-editor-dialog__action-list {
  display: grid;
  align-content: start;
  gap: 8px;
  min-height: 0;
  overflow-y: auto;
}

.route-editor-dialog__action-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.route-editor-dialog__action-add {
  display: flex;
  gap: 8px;
}

.route-editor-dialog__action-item {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid rgb(117 191 255 / 16%);
  border-radius: 4px;
  background: rgb(4 20 39 / 72%);
}

.route-editor-dialog__action-item label {
  min-width: 0;
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}

.route-editor-dialog__action-item span {
  color: rgb(229 248 255 / 72%);
  font-size: 12px;
}

.route-editor-dialog__action-item select,
.route-editor-dialog__action-item input {
  width: 100%;
  min-height: 30px;
  padding: 4px 8px;
  border: 1px solid rgb(117 191 255 / 24%);
  border-radius: 4px;
  color: #ffffff;
  background: rgb(4 20 39 / 86%);
  font-size: 12px;
}

.route-action-dialog {
  position: absolute;
  inset: 0;
  z-index: 34;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgb(1 8 17 / 42%);
  backdrop-filter: blur(3px);
}

.route-action-dialog__panel {
  width: min(360px, calc(100vw - 32px));
  border: 1px solid rgb(65 196 255 / 42%);
  border-radius: 8px;
  color: #e5f8ff;
  background:
    linear-gradient(135deg, rgb(7 26 46 / 96%), rgb(5 14 27 / 92%)),
    radial-gradient(circle at 18% 0%, rgb(28 158 255 / 18%), transparent 44%);
  box-shadow:
    inset 0 0 24px rgb(28 158 255 / 10%),
    0 22px 58px rgb(0 0 0 / 36%);
}

.route-action-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px;
  border-bottom: 1px solid rgb(117 191 255 / 18%);
}

.route-action-dialog__header strong {
  color: #8fe3ff;
  font-size: 14px;
  font-weight: 600;
}

.route-action-dialog__header button,
.route-action-dialog__item button {
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid rgb(117 191 255 / 22%);
  border-radius: 4px;
  color: #dff5ff;
  background: rgb(9 30 52 / 76%);
  font-size: 12px;
  cursor: pointer;
}

.route-action-dialog__body {
  padding: 14px;
}

.route-action-dialog__point {
  min-height: 32px;
  margin-bottom: 12px;
  padding: 8px 10px;
  border: 1px solid rgb(117 191 255 / 18%);
  border-radius: 4px;
  color: #8fe3ff;
  background: rgb(9 30 52 / 54%);
  font-size: 12px;
}

.route-action-dialog__field {
  display: block;
  margin-bottom: 12px;
  color: rgb(229 248 255 / 82%);
  font-size: 12px;
}

.route-action-dialog__field span {
  display: block;
  margin-bottom: 6px;
  color: rgb(143 227 255 / 82%);
}

.route-action-dialog__field select,
.route-action-dialog__field input {
  width: 100%;
  min-height: 32px;
  padding: 4px 8px;
  border: 1px solid rgb(117 191 255 / 24%);
  border-radius: 4px;
  color: #ffffff;
  background: rgb(4 20 39 / 86%);
  font-size: 12px;
}

.route-action-dialog__add {
  width: 100%;
  min-height: 34px;
  margin: 2px 0 12px;
  border: 1px solid rgb(65 196 255 / 62%);
  border-radius: 4px;
  color: #ffffff;
  background: linear-gradient(135deg, rgb(20 154 255 / 88%), rgb(16 92 152 / 82%));
  cursor: pointer;
}

.route-action-dialog__add:disabled {
  cursor: not-allowed;
  opacity: 0.42;
}

.route-action-dialog__list {
  display: grid;
  gap: 8px;
  max-height: 180px;
  overflow-y: auto;
}

.route-action-dialog__list p {
  margin: 4px 0 0;
  color: rgb(229 248 255 / 64%);
  font-size: 12px;
}

.route-action-dialog__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 34px;
  padding: 6px 8px;
  border: 1px solid rgb(117 191 255 / 16%);
  border-radius: 4px;
  background: rgb(9 30 52 / 54%);
  font-size: 12px;
}

.route-action-dialog__item span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.route-action-dialog__json {
  display: block;
  margin-top: 12px;
  color: rgb(229 248 255 / 82%);
  font-size: 12px;
}

.route-action-dialog__json span {
  display: block;
  margin-bottom: 6px;
  color: rgb(143 227 255 / 82%);
}

.route-action-dialog__json textarea {
  width: 100%;
  min-height: 92px;
  padding: 8px;
  resize: vertical;
  border: 1px solid rgb(117 191 255 / 24%);
  border-radius: 4px;
  color: #ffffff;
  background: rgb(4 20 39 / 86%);
  font-family: Consolas, "Courier New", monospace;
  font-size: 12px;
  line-height: 1.45;
}

.route-action-dialog__json-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 8px;
}

.route-action-dialog__json-actions button {
  min-height: 32px;
  border: 1px solid rgb(117 191 255 / 22%);
  border-radius: 4px;
  color: #dff5ff;
  background: rgb(9 30 52 / 76%);
  font-size: 12px;
  cursor: pointer;
}

.route-action-dialog__json-actions button:hover {
  border-color: rgb(103 210 255 / 62%);
  color: #ffffff;
}

.control-panel {
  position: absolute;
  top: var(--control-panel-gutter);
  right: var(--control-panel-gutter);
  z-index: 10;
  width: var(--control-panel-width);
  max-height: calc(100vh - (var(--control-panel-gutter) * 2));
  padding: var(--control-panel-padding);
  overflow-y: auto;
  border-radius: 8px;
  color: white;
  background: rgb(0 0 0 / 70%);
  font-family: Arial, sans-serif;
  font-size: var(--control-panel-font-size);
}

.control-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
  color: #e5f8ff;
  font-size: var(--chip-font-size);
  letter-spacing: 0.06em;
}

.control-panel__header strong {
  color: #8fe3ff;
  font-weight: 600;
}

.control-tabs {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 4px;
  margin-bottom: 12px;
}

.control-tabs button {
  min-width: 0;
  min-height: 28px;
  padding: 0 4px;
  border: 1px solid rgb(117 191 255 / 24%);
  border-radius: 4px;
  color: rgb(229 248 255 / 72%);
  background: rgb(11 35 58 / 72%);
  font-size: 11px;
  cursor: pointer;
}

.control-tabs button:hover,
.control-tabs button.is-active {
  border-color: rgb(103 210 255 / 68%);
  color: #ffffff;
  background: rgb(20 104 166 / 84%);
}

.control-panel__body {
  min-height: 270px;
}

.control-panel__section h3:first-child {
  margin-top: 0;
}

.control-panel__footer {
  position: sticky;
  bottom: calc(var(--control-panel-padding) * -1);
  margin: var(--control-panel-padding) calc(var(--control-panel-padding) * -1) calc(var(--control-panel-padding) * -1);
  padding: 10px var(--control-panel-padding) var(--control-panel-padding);
  border-top: 1px solid rgb(117 191 255 / 18%);
  background: linear-gradient(180deg, rgb(0 0 0 / 24%), rgb(0 0 0 / 82%));
}

.control-panel__footer p {
  min-height: 16px;
  margin: 0 0 8px;
  color: rgb(143 227 255 / 82%);
  font-size: 11px;
  line-height: 1.35;
}

.control-panel__inline-actions {
  margin-top: 8px;
}

.control-panel::-webkit-scrollbar {
  width: 6px;
}

.control-panel::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgb(117 191 255 / 32%);
}

h3 {
  margin: 15px 0 10px;
  font-size: 13px;
}

h3:first-child {
  margin-top: 0;
}

.sub-label {
  margin-bottom: 3px;
  color: #aaa;
  font-size: 11px;
}

.axis-row {
  display: flex;
  gap: 3px;
  margin-bottom: 8px;
}

.axis-field {
  flex: 1;
}

.axis-field label {
  display: block;
  font-size: 10px;
}

input[type="number"] {
  width: 100%;
  padding: 2px;
  font-size: 11px;
}

input[type="range"] {
  width: 100%;
}

.control-field {
  margin-bottom: 10px;
}

.color-field {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.button-row {
  display: flex;
  gap: 10px;
  margin-top: 5px;
}

.button-row button {
  flex: 1;
  padding: 8px 12px;
  border: none;
  border-radius: 4px;
  color: white;
  background: #444;
  font-size: 14px;
  cursor: pointer;
}

.button-row button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.button-row .primary {
  background: #2266aa;
}

@media (max-width: 960px) {
  .route-recorder-panel {
    top: 88px;
    left: 16px;
  }

  .camera-snapshot-panel {
    top: 88px;
    left: 16px;
  }

  .return-campus-chip {
    left: 16px;
  }

  .logout-chip {
    top: 88px;
    right: 16px;
  }
}

@media (min-width: 1800px) and (min-height: 960px) {
  .app-shell {
    --dashboard-center-inset: min(22vw, 420px);
    --dashboard-side-width: max(350px, min(21vw, 400px));
    --control-panel-width: 316px;
    --control-panel-padding: 13px;
  }
}

@media (min-width: 2400px) and (min-height: 1300px) {
  .app-shell {
    --dashboard-center-inset: min(21vw, 470px);
    --dashboard-side-width: max(390px, min(18vw, 440px));
    --dashboard-title-height: 86px;
    --dashboard-title-width: 1880px;
    --dashboard-title-font-size: clamp(28px, 1.55vw, 40px);
    --floating-panel-left: 32px;
    --floating-panel-top: 24px;
    --screen-gutter: 32px;
    --chip-height: 42px;
    --chip-padding-x: 18px;
    --chip-font-size: 14px;
    --control-panel-gutter: 24px;
    --control-panel-width: 344px;
    --control-panel-padding: 14px;
    --control-panel-font-size: 12px;
  }
}

@media (max-width: 720px) {
  .route-recorder-panel {
    right: 16px;
    width: auto;
  }

  .camera-snapshot-panel {
    top: 20px;
    left: 16px;
    width: 196px;
  }

  .return-campus-chip {
    top: 20px;
    min-height: 34px;
    padding: 0 14px;
    font-size: 12px;
  }

  .logout-chip {
    top: 84px;
    min-height: 34px;
    padding: 0 14px;
    font-size: 12px;
  }
}
</style>
