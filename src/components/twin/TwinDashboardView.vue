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
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import {
  CSS2DObject,
  CSS2DRenderer,
} from "three/addons/renderers/CSS2DRenderer.js";
import DashboardHud from "../hud/DashboardHud.vue";
import {
  onlineDevices,
  selectedDevice,
  selectedDeviceId,
  saveSelectedDeviceScenePath,
  setSelectedDeviceFocusFrame,
  setSelectedDeviceScreenPosition,
} from "../hud/hudState.js";
import { environmentPreloadStore } from "../../loading/environmentPreloadStore.js";
import { gltfPreloadStore } from "../../loading/gltfPreloadStore.js";
import {
  BUILDING_HIGHLIGHT,
  resolveBuildingHighlight,
} from "./buildingHighlightState.js";
import {
  createExpandedShellGeometry,
  createHoverShadowLayers,
  getHoverShellOffset,
  getLabelAnchorPosition,
  resolveInteractiveBuildingRoot,
} from "./buildingSceneUtils.js";
import { resolveDeviceCameraFocusTarget } from "./deviceCameraFocus.js";
import { resolveDeviceHudAnchorWorld } from "./deviceHudAnchor.js";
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
  resolveRecordedPathPreviewPoints,
  undoRecordedPathPoint,
} from "./devicePathRecording.js";
import { createDevicePathTube } from "./devicePathTube.js";
import { buildDeviceSceneEntries } from "./deviceSceneLayout.js";

defineEmits(["logout"]);

const sceneRoot = ref(null);
const showBusinessPanels = ref(true);
const showModelControls = ref(false);
const showRouteRecorderPanel = ref(false);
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
const OUTSIDE_BASE_MODEL_URLS = [
  "/glb/outside/dimian.glb",
  "/glb/outside/factory.glb",
  "/glb/outside/waiwei.glb",
  "/glb/outside/langezi.glb",
];
const BUILDING_DEFS = [
  { id: "building-a", url: "/glb/outside/building-a.glb", label: "展览馆", labelOffset: 6.5 },
  { id: "building-b", url: "/glb/outside/building-b.glb", label: "展览馆", labelOffset: 6.5 },
  { id: "building-c", url: "/glb/outside/building-c.glb", label: "展览馆", labelOffset: 6.5 },
  { id: "building-d", url: "/glb/outside/building-d.glb", label: "展览馆", labelOffset: 6.5 },
  { id: "building-e", url: "/glb/outside/building-e.glb", label: "展览馆", labelOffset: 6.5 },
  { id: "building-f", url: "/glb/outside/building-f.glb", label: "展览馆", labelOffset: 6.5 },
  { id: "building-g", url: "/glb/outside/building-g.glb", label: "展览馆", labelOffset: 6.5 },
  { id: "building-h", url: "/glb/outside/building-h.glb", label: "展览馆", labelOffset: 6.5 },
];
const [defaultHoverShadowLayer] = createHoverShadowLayers();
const hoverShellOffsetRatio = ref(0.02);
const hoverShellOpacity = ref(0.1);
const hoverShellFeather = ref(0.6);
const hoverShellGlowIntensity = ref(0.8);
const hoverBloomStrength = ref(0.2);
const hoverBloomRadius = ref(0.2);
const hoverBloomThreshold = ref(0.2);
const HOVER_SHADOW_STYLE = Object.freeze({
  minOffset: 0.08,
  maxOffset: 0.18,
});
const ENABLE_HOVER_BLOOM = true;
const BASE_SCENE_LAYER = 0;
const HOVER_BLOOM_LAYER = 1;
const hoveredBuildingId = ref(null);

const defaultCameraPos = ref(readStoredVector("cameraPos", [-60, 70, 210]));
const defaultCameraTarget = ref(readStoredVector("cameraTarget", [0, 0, 0]));
const isRecordingPath = ref(false);
const recordedPathPoints = ref([]);
const isRecordedPathClosed = ref(false);
const routeRecordMessage = ref("开启后点击场景地面打点");

const cameraNearLabel = computed(() => cameraNear.value.toFixed(1));
const exposureLabel = computed(() => exposure.value.toFixed(2));
const wallOpacityLabel = computed(() => wallOpacity.value.toFixed(1));
const scanSpeedLabel = computed(() => scanSpeed.value.toFixed(2));
const scanWidthLabel = computed(() => scanWidth.value.toFixed(2));
const scanIntervalLabel = computed(() => scanInterval.value.toFixed(1));
const hoverShellOffsetRatioLabel = computed(() => hoverShellOffsetRatio.value.toFixed(3));
const hoverShellOpacityLabel = computed(() => hoverShellOpacity.value.toFixed(2));
const hoverShellFeatherLabel = computed(() => hoverShellFeather.value.toFixed(2));
const hoverShellGlowIntensityLabel = computed(() => hoverShellGlowIntensity.value.toFixed(2));
const hoverBloomStrengthLabel = computed(() => hoverBloomStrength.value.toFixed(2));
const hoverBloomRadiusLabel = computed(() => hoverBloomRadius.value.toFixed(2));
const hoverBloomThresholdLabel = computed(() => hoverBloomThreshold.value.toFixed(2));

let renderer;
let labelRenderer;
let scene;
let camera;
let controls;
let animationFrame = 0;
let wallUniforms = null;
let bloomComposer;
let finalComposer;
let bloomPass;
let finalBlendPass;
let finalOutputPass;
const loader = new GLTFLoader();
const outsideSceneGroup = new THREE.Group();
const deviceSceneGroup = new THREE.Group();
const interactiveBuildings = new Map();
const deviceSceneInstances = new Map();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const bloomLayer = new THREE.Layers();
let outsideModelsFinished = 0;
let outsideEdgeShadow = null;
let deviceSceneSyncToken = 0;
const deviceAnimationClock = new THREE.Clock();
const deviceFocusTarget = {
  target: new THREE.Vector3(),
  active: false,
  trackingDeviceId: null,
};
const pathRecordingPointerOptions = { capture: true };

bloomLayer.set(HOVER_BLOOM_LAYER);

function readStoredVector(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    const value = saved ? JSON.parse(saved) : fallback;
    return Array.isArray(value) && value.length === 3 ? value : fallback;
  } catch {
    return fallback;
  }
}

function updateVector(vectorRef, index, value) {
  const next = [...vectorRef.value];
  next[index] = Number.parseFloat(value) || 0;
  vectorRef.value = next;
}

function resetCamera() {
  if (!camera || !controls) return;
  camera.position.set(...defaultCameraPos.value);
  controls.target.set(...defaultCameraTarget.value);
  controls.update();
}

function saveCameraView() {
  if (!camera || !controls) return;
  const position = camera.position.toArray();
  const target = controls.target.toArray();
  defaultCameraPos.value = position;
  defaultCameraTarget.value = target;
  localStorage.setItem("cameraPos", JSON.stringify(position));
  localStorage.setItem("cameraTarget", JSON.stringify(target));
}

function handlePanelShortcut(event) {
  const panelShortcuts = {
    F1: showBusinessPanels,
    F2: showModelControls,
    F3: showRouteRecorderPanel,
  };
  const targetPanel = panelShortcuts[event.key];

  if (!targetPanel) return;

  event.preventDefault();
  targetPanel.value = !targetPanel.value;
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(sceneRoot.value.clientWidth, sceneRoot.value.clientHeight);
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

  scene.add(outsideSceneGroup);
  scene.add(deviceSceneGroup);
  addPathRecordingGround();
  addLights();
  loadEnvironment();
  loadOutsideModels();
  syncDeviceSceneInstances(deviceSceneEntries.value);
  if (enableWall) {
    loadWall("/wall.glb");
  }

  window.addEventListener("resize", resizeScene);
  window.addEventListener("keydown", handlePanelShortcut);
  renderer.domElement.addEventListener("pointerdown", handleScenePointerDown, pathRecordingPointerOptions);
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
  if (!ENABLE_HOVER_BLOOM) return;

  const renderSize = new THREE.Vector2(
    sceneRoot.value.clientWidth,
    sceneRoot.value.clientHeight,
  );

  bloomPass = new UnrealBloomPass(
    renderSize,
    hoverBloomStrength.value,
    hoverBloomRadius.value,
    hoverBloomThreshold.value,
  );

  bloomComposer = new EffectComposer(renderer);
  bloomComposer.renderToScreen = false;
  bloomComposer.addPass(new RenderPass(scene, camera));
  bloomComposer.addPass(bloomPass);

  finalBlendPass = new ShaderPass(
    new THREE.ShaderMaterial({
      uniforms: {
        baseTexture: { value: null },
        bloomTexture: { value: bloomComposer.renderTarget2.texture },
      },
      vertexShader: `
        varying vec2 vUv;

        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D baseTexture;
        uniform sampler2D bloomTexture;
        varying vec2 vUv;

        void main() {
          vec4 baseColor = texture2D(baseTexture, vUv);
          vec4 bloomColor = texture2D(bloomTexture, vUv);
          gl_FragColor = baseColor + bloomColor;
        }
      `,
      defines: {},
    }),
    "baseTexture",
  );
  finalBlendPass.material.transparent = true;

  finalComposer = new EffectComposer(renderer);
  finalComposer.addPass(new RenderPass(scene, camera));
  finalComposer.addPass(finalBlendPass);
  finalOutputPass = new OutputPass();
  finalComposer.addPass(finalOutputPass);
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
  environmentPreloadStore.preload("/daytime.exr").then((texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
    scene.background = texture;
  }).catch((error) => {
    console.error("Failed to load environment texture: /daytime.exr", error);
  });
}

function loadModel(
  url,
  position = [0, 0, 0],
  scale = 1,
  parent = scene,
  onComplete = null,
) {
  gltfPreloadStore.instantiate(url).then((model) => {
    model.position.set(...position);
    model.scale.setScalar(scale);
    parent.add(model);
    onComplete?.(null, model);
  }).catch((error) => {
    console.error(`Failed to load model: ${url}`, error);
    onComplete?.(error, null);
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

const deviceSceneEntries = computed(() => buildDeviceSceneEntries(onlineDevices.value));
const selectedDeviceSceneEntry = computed(() => (
  deviceSceneEntries.value.find((entry) => entry.deviceId === selectedDeviceId.value) ?? null
));
const canConfirmRecordedPath = computed(() => recordedPathPoints.value.length >= 2);

let pathRecordingGround = null;
let pathRecordingPreview = null;
let pathRecordingPointMarkers = null;
const pathRecordingPickPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function clearDeviceSceneInstances() {
  deviceSceneInstances.forEach((instance) => {
    clearDeviceRoute(instance);
    const { model } = instance;
    deviceSceneGroup.remove(model);
  });
  deviceSceneInstances.clear();
}

function clearDeviceRoute(instance) {
  if (!instance?.routeMesh) return;

  deviceSceneGroup.remove(instance.routeMesh);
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
  deviceSceneInstances.forEach((instance, deviceId) => {
    if (selectedDeviceId.value !== deviceId || !instance.pathMotion) {
      clearDeviceRoute(instance);
      return;
    }

    if (!instance.routeMesh) {
      instance.routeMesh = createDevicePathTube(instance.pathMotion.curve, {
        tubeRadius: instance.pathMotion.tubeRadius,
        closed: instance.pathMotion.closed,
      });
      deviceSceneGroup.add(instance.routeMesh);
    }
  });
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
  routeRecordMessage.value = enabled
    ? "点击场景地面添加路径点"
    : "开启后点击场景地面打点";
}

function togglePathRecording() {
  setPathRecordingEnabled(!isRecordingPath.value);
}

function undoRecordedPath() {
  recordedPathPoints.value = undoRecordedPathPoint(recordedPathPoints.value);
  routeRecordMessage.value = recordedPathPoints.value.length
    ? `已记录 ${recordedPathPoints.value.length} 个点`
    : "已撤销到空路径";
  updatePathRecordingPreview();
}

function clearRecordedPath() {
  recordedPathPoints.value = clearRecordedPathPoints();
  routeRecordMessage.value = isRecordingPath.value
    ? "已清空，继续点击地面打点"
    : "开启后点击场景地面打点";
  clearPathRecordingPreview();
}

function toggleRecordedPathClosed() {
  isRecordedPathClosed.value = !isRecordedPathClosed.value;
  updatePathRecordingPreview();
}

function createRecordedPathDraft() {
  return finalizeRecordedPath(
    recordedPathPoints.value,
    selectedDevice.value?.scene?.path,
    { closed: isRecordedPathClosed.value },
  );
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

  const instance = deviceSceneInstances.get(selectedDevice.value.id);
  if (!instance) {
    routeRecordMessage.value = "当前设备模型尚未加载完成";
    return;
  }

  instance.pathMotion = createDevicePathMotion(createRecordedPathDraft());
  instance.progress = 0;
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
  const didSave = saveSelectedDeviceScenePath(nextPath);
  setPathRecordingEnabled(false);
  recordedPathPoints.value = clearRecordedPathPoints();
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
    loadModel(entry.url, entry.position, entry.scale, deviceSceneGroup, (error, model) => {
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

      const bounds = new THREE.Box3().setFromObject(model);
      const anchorWorld = resolveDeviceHudAnchorWorld(bounds);
      const hudAnchorLocal = model.worldToLocal(anchorWorld.clone());
      const pathMotion = entry.path ? createDevicePathMotion(entry.path) : null;
      const initialSample = pathMotion?.sample(0) ?? null;

      if (initialSample) {
        model.position.copy(initialSample.position);
        model.lookAt(initialSample.position.clone().add(initialSample.tangent));
      }

      deviceSceneInstances.set(entry.deviceId, {
        model,
        hudAnchorLocal,
        pathMotion,
        progress: 0,
        routeMesh: null,
      });

      syncSelectedDeviceRoute();
    });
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

function syncSelectedDeviceHudPosition() {
  if (!renderer || !camera || !deviceFocusTarget.trackingDeviceId) {
    setSelectedDeviceScreenPosition(null);
    setSelectedDeviceFocusFrame(null);
    return;
  }

  const instance = deviceSceneInstances.get(deviceFocusTarget.trackingDeviceId);
  if (!instance) {
    setSelectedDeviceScreenPosition(null);
    setSelectedDeviceFocusFrame(null);
    return;
  }

  const bounds = new THREE.Box3().setFromObject(instance.model);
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

function createHoverShellMaterial(layer) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uGlowColor: { value: new THREE.Color(layer.color) },
      uHoverOpacity: { value: layer.opacity },
      uGlowIntensity: { value: layer.glowIntensity },
      uHoverFeather: { value: layer.feather },
    },
    vertexShader: `
      varying vec3 vShellNormal;
      varying vec3 vViewDirection;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vShellNormal = normalize(normalMatrix * normal);
        vViewDirection = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uGlowColor;
      uniform float uHoverOpacity;
      uniform float uGlowIntensity;
      uniform float uHoverFeather;
      varying vec3 vShellNormal;
      varying vec3 vViewDirection;

      void main() {
        float rim = 1.0 - max(dot(normalize(vShellNormal), normalize(vViewDirection)), 0.0);
        float edgeStart = mix(0.9, 0.8, clamp(uHoverFeather, 0.0, 1.0));
        float glowBand = smoothstep(edgeStart, 1.0, rim);
        float alpha = pow(glowBand, 2.4) * uHoverOpacity;

        if (alpha <= 0.001) {
          discard;
        }

        vec3 color = uGlowColor * (0.18 + (glowBand * uGlowIntensity));
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    lights: false,
  });
  material.toneMapped = false;
  material.userData.hoverUniforms = material.uniforms;

  return material;
}

function createBuildingHoverShadowShell(model, bounds) {
  const shellGroup = new THREE.Group();
  const baseShellOffset = getHoverShellOffset(bounds, {
    ratio: hoverShellOffsetRatio.value,
    minOffset: HOVER_SHADOW_STYLE.minOffset,
    maxOffset: HOVER_SHADOW_STYLE.maxOffset,
  });

  model.updateWorldMatrix(true, true);

  resolveHoverShadowLayers().forEach((layer, index) => {
    model.traverse((object) => {
      if (!object.isMesh || !object.geometry?.attributes?.position || !object.geometry?.attributes?.normal) {
        return;
      }

      const shellOffset = baseShellOffset * layer.offsetScale;
      const shellMesh = new THREE.Mesh(
        createExpandedShellGeometry(object.geometry, shellOffset),
        createHoverShellMaterial({
          ...layer,
        }),
      );
      shellMesh.position.copy(object.getWorldPosition(new THREE.Vector3()));
      shellMesh.quaternion.copy(object.getWorldQuaternion(new THREE.Quaternion()));
      shellMesh.scale.copy(object.getWorldScale(new THREE.Vector3()));
      shellMesh.raycast = () => null;
      shellMesh.renderOrder = 6 + index;
      shellMesh.layers.set(HOVER_BLOOM_LAYER);
      shellGroup.add(shellMesh);
    });
  });

  shellGroup.visible = false;
  shellGroup.renderOrder = 6;
  shellGroup.layers.set(HOVER_BLOOM_LAYER);
  shellGroup.userData.highlightState = BUILDING_HIGHLIGHT.IDLE;
  return shellGroup;
}

function registerInteractiveBuilding(definition, model) {
  model.userData.buildingId = definition.id;
  model.updateWorldMatrix(true, true);

  const bounds = new THREE.Box3().setFromObject(model);
  if (bounds.isEmpty()) return;

  const labelObject = createBuildingLabel(definition, model, bounds);
  const hoverShadowShell = createBuildingHoverShadowShell(model, bounds);

  interactiveBuildings.set(definition.id, {
    ...definition,
    group: model,
    bounds,
    labelObject,
    hoverShadowShell,
  });

  model.add(labelObject);
  scene.add(hoverShadowShell);
  applyBuildingHighlightState();
}

function resolveHoverShadowLayers() {
  return [
    {
      color: defaultHoverShadowLayer.color,
      offsetScale: defaultHoverShadowLayer.offsetScale,
      opacity: hoverShellOpacity.value,
      feather: hoverShellFeather.value,
      glowIntensity: hoverShellGlowIntensity.value,
    },
  ];
}

function rebuildHoverShadowShells() {
  interactiveBuildings.forEach((building, buildingId) => {
    building.hoverShadowShell.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry?.dispose();
      object.material?.dispose?.();
    });
    scene.remove(building.hoverShadowShell);

    const hoverShadowShell = createBuildingHoverShadowShell(building.group, building.bounds);
    building.hoverShadowShell = hoverShadowShell;
    scene.add(hoverShadowShell);

    const state = resolveBuildingHighlight({
      buildingId,
      hoveredBuildingId: hoveredBuildingId.value,
    });
    applyHoverShadowStyle(building, state);
  });
}

function updateHoverShellMaterialUniforms() {
  interactiveBuildings.forEach((building) => {
    building.hoverShadowShell.traverse((object) => {
      if (!object.isMesh) return;
      const uniforms = object.material?.userData?.hoverUniforms;
      if (!uniforms) return;

      uniforms.uHoverOpacity.value = hoverShellOpacity.value;
      uniforms.uHoverFeather.value = hoverShellFeather.value;
      uniforms.uGlowIntensity.value = hoverShellGlowIntensity.value;
    });
  });
}

function updateHoverBloomPass() {
  if (!bloomPass) return;
  bloomPass.strength = hoverBloomStrength.value;
  bloomPass.radius = hoverBloomRadius.value;
  bloomPass.threshold = hoverBloomThreshold.value;
}

function applyHoverShadowStyle(building, state) {
  const { hoverShadowShell } = building;
  hoverShadowShell.userData.highlightState = state;
  hoverShadowShell.visible = state === BUILDING_HIGHLIGHT.HOVERED;
}

function applyBuildingHighlightState() {
  interactiveBuildings.forEach((building, buildingId) => {
    const state = resolveBuildingHighlight({
      buildingId,
      hoveredBuildingId: hoveredBuildingId.value,
    });

    applyHoverShadowStyle(building, state);
  });
}

function updatePointerFromEvent(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function findBuildingIdFromEvent(event) {
  if (isRecordingPath.value) return null;

  updatePointerFromEvent(event);
  raycaster.setFromCamera(pointer, camera);

  const intersections = raycaster.intersectObjects(outsideSceneGroup.children, true);
  const hitRoot = intersections.length
    ? resolveInteractiveBuildingRoot(intersections[0].object)
    : null;

  return hitRoot?.userData?.buildingId ?? null;
}

function handleScenePointerDown(event) {
  if (!isRecordingPath.value || !pathRecordingGround || event.button !== 0) {
    return;
  }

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
  routeRecordMessage.value = `已记录 ${recordedPathPoints.value.length} 个点`;
  updatePathRecordingPreview();
}

function handlePointerMove(event) {
  const buildingId = findBuildingIdFromEvent(event);
  if (hoveredBuildingId.value === buildingId) return;

  hoveredBuildingId.value = buildingId;
  applyBuildingHighlightState();
}

function handlePointerLeave() {
  if (hoveredBuildingId.value === null) return;

  hoveredBuildingId.value = null;
  applyBuildingHighlightState();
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

  deviceSceneInstances.forEach((instance) => {
    if (!instance.pathMotion) {
      return;
    }

    instance.progress = advanceDevicePathProgress(
      instance.progress,
      instance.pathMotion.resolveDeltaProgress(deltaSeconds),
      instance.pathMotion.closed,
    );

    const sample = instance.pathMotion.sample(instance.progress);
    instance.model.position.copy(sample.position);
    instance.model.lookAt(sample.position.clone().add(sample.tangent));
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
  syncSelectedDeviceHudPosition();
  if (ENABLE_HOVER_BLOOM) {
    renderSceneWithHoverBloom();
  } else {
    renderer.render(scene, camera);
  }
  labelRenderer?.render(scene, camera);
}

function renderSceneWithHoverBloom() {
  if (!renderer || !scene || !camera || !bloomComposer || !finalComposer) {
    renderer?.render(scene, camera);
    return;
  }

  const previousBackground = scene.background;
  const previousMask = camera.layers.mask;

  scene.background = null;
  camera.layers.set(HOVER_BLOOM_LAYER);
  bloomComposer.render();

  scene.background = previousBackground;
  camera.layers.set(BASE_SCENE_LAYER);
  finalComposer.render();
  camera.layers.mask = previousMask;
}

function resizeScene() {
  if (!sceneRoot.value || !renderer || !camera) return;
  const { clientWidth, clientHeight } = sceneRoot.value;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
  bloomComposer?.setSize(clientWidth, clientHeight);
  finalComposer?.setSize(clientWidth, clientHeight);
  labelRenderer?.setSize(clientWidth, clientHeight);
}

function disposeScene() {
  cancelAnimationFrame(animationFrame);
  window.removeEventListener("resize", resizeScene);
  window.removeEventListener("keydown", handlePanelShortcut);
  renderer?.domElement?.removeEventListener("pointerdown", handleScenePointerDown, pathRecordingPointerOptions);
  renderer?.domElement?.removeEventListener("pointermove", handlePointerMove);
  renderer?.domElement?.removeEventListener("pointerleave", handlePointerLeave);
  controls?.dispose();
  interactiveBuildings.clear();
  clearDeviceSceneInstances();
  clearPathRecordingPreview();
  setSelectedDeviceScreenPosition(null);
  setSelectedDeviceFocusFrame(null);
  hoveredBuildingId.value = null;
  scene?.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry?.dispose();
    if (Array.isArray(object.material)) {
      object.material.forEach((material) => material.dispose());
    } else {
      object.material?.dispose();
    }
  });
  bloomPass?.dispose();
  finalBlendPass?.material?.dispose?.();
  finalOutputPass?.dispose?.();
  bloomComposer?.dispose();
  finalComposer?.dispose();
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

watch([hoverShellOpacity, hoverShellFeather, hoverShellGlowIntensity], () => {
  updateHoverShellMaterialUniforms();
});

watch(hoverShellOffsetRatio, () => {
  rebuildHoverShadowShells();
});

watch([hoverBloomStrength, hoverBloomRadius, hoverBloomThreshold], () => {
  updateHoverBloomPass();
});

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

watch(selectedDeviceSceneEntry, (entry) => {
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
  initScene();
});

onBeforeUnmount(disposeScene);
</script>

<template>
  <div class="app-shell">
    <div
      ref="sceneRoot"
      class="scene-root"
    />
    <DashboardHud :show-business-panels="showBusinessPanels" />

    <button
      class="logout-chip"
      type="button"
      @click="$emit('logout')"
    >
      退出登录
    </button>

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
      v-show="showModelControls"
      class="control-panel"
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
            :value="defaultCameraPos[0]"
            @input="updateVector(defaultCameraPos, 0, $event.target.value)"
          >
        </div>
        <div class="axis-field">
          <label>Y</label>
          <input
            type="number"
            :value="defaultCameraPos[1]"
            @input="updateVector(defaultCameraPos, 1, $event.target.value)"
          >
        </div>
        <div class="axis-field">
          <label>Z</label>
          <input
            type="number"
            :value="defaultCameraPos[2]"
            @input="updateVector(defaultCameraPos, 2, $event.target.value)"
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
            :value="defaultCameraTarget[0]"
            @input="updateVector(defaultCameraTarget, 0, $event.target.value)"
          >
        </div>
        <div class="axis-field">
          <label>Y</label>
          <input
            type="number"
            step="0.01"
            :value="defaultCameraTarget[1]"
            @input="updateVector(defaultCameraTarget, 1, $event.target.value)"
          >
        </div>
        <div class="axis-field">
          <label>Z</label>
          <input
            type="number"
            step="0.01"
            :value="defaultCameraTarget[2]"
            @input="updateVector(defaultCameraTarget, 2, $event.target.value)"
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

      <div class="button-row">
        <button
          class="primary"
          @click="saveCameraView"
        >
          保存视角
        </button>
        <button @click="resetCamera">
          重置视角
        </button>
      </div>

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

      <h3>悬浮辉光</h3>
      <div class="control-field">
        <label>外扩比例: {{ hoverShellOffsetRatioLabel }}</label>
        <input
          v-model.number="hoverShellOffsetRatio"
          type="range"
          min="0.005"
          max="0.04"
          step="0.001"
        >
      </div>
      <div class="control-field">
        <label>壳体透明度: {{ hoverShellOpacityLabel }}</label>
        <input
          v-model.number="hoverShellOpacity"
          type="range"
          min="0.05"
          max="0.8"
          step="0.01"
        >
      </div>
      <div class="control-field">
        <label>边缘羽化: {{ hoverShellFeatherLabel }}</label>
        <input
          v-model.number="hoverShellFeather"
          type="range"
          min="0.3"
          max="0.95"
          step="0.01"
        >
      </div>
      <div class="control-field">
        <label>发光强度: {{ hoverShellGlowIntensityLabel }}</label>
        <input
          v-model.number="hoverShellGlowIntensity"
          type="range"
          min="0.5"
          max="4"
          step="0.05"
        >
      </div>
      <div class="control-field">
        <label>Bloom 强度: {{ hoverBloomStrengthLabel }}</label>
        <input
          v-model.number="hoverBloomStrength"
          type="range"
          min="0"
          max="2"
          step="0.01"
        >
      </div>
      <div class="control-field">
        <label>Bloom 半径: {{ hoverBloomRadiusLabel }}</label>
        <input
          v-model.number="hoverBloomRadius"
          type="range"
          min="0"
          max="1"
          step="0.01"
        >
      </div>
      <div class="control-field">
        <label>Bloom 阈值: {{ hoverBloomThresholdLabel }}</label>
        <input
          v-model.number="hoverBloomThreshold"
          type="range"
          min="0"
          max="1"
          step="0.01"
        >
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  width: 100vw;
  height: 100vh;
}

.scene-root {
  position: relative;
  width: 100%;
  height: 100%;
}

.logout-chip {
  position: absolute;
  top: 20px;
  right: 24px;
  z-index: 30;
  min-height: 38px;
  padding: 0 16px;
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

.route-recorder-panel {
  position: absolute;
  top: 20px;
  left: 24px;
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

.control-panel {
  position: absolute;
  top: 20px;
  right: 20px;
  z-index: 10;
  width: 240px;
  padding: 10px;
  border-radius: 8px;
  color: white;
  background: rgb(0 0 0 / 70%);
  font-family: Arial, sans-serif;
  font-size: 11px;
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

.button-row .primary {
  background: #2266aa;
}

@media (max-width: 960px) {
  .route-recorder-panel {
    top: 88px;
    left: 16px;
  }

  .logout-chip {
    top: 88px;
    right: 16px;
  }
}

@media (max-width: 720px) {
  .route-recorder-panel {
    right: 16px;
    width: auto;
  }

  .logout-chip {
    top: 84px;
    min-height: 34px;
    padding: 0 14px;
    font-size: 12px;
  }
}
</style>
