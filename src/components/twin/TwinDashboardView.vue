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
import {
  CSS2DObject,
  CSS2DRenderer,
} from "three/addons/renderers/CSS2DRenderer.js";
import DashboardHud from "../hud/DashboardHud.vue";
import { environmentPreloadStore } from "../../loading/environmentPreloadStore.js";
import { gltfPreloadStore } from "../../loading/gltfPreloadStore.js";
import {
  BUILDING_HIGHLIGHT,
  resolveBuildingHighlight,
} from "./buildingHighlightState.js";
import {
  createGlowBandLayout,
  createGlowDimensions,
  getLabelAnchorPosition,
  resolveInteractiveBuildingRoot,
} from "./buildingSceneUtils.js";

defineEmits(["logout"]);

const sceneRoot = ref(null);
const guiCollapsed = ref(true);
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
const HOVER_GLOW_STYLE = Object.freeze({
  shellOpacity: 0.12,
  baseOpacity: 0.18,
  scale: 1.03,
});
const SELECTED_GLOW_STYLE = Object.freeze({
  shellOpacity: 0.2,
  baseOpacity: 0.28,
  scale: 1.08,
});
const hoveredBuildingId = ref(null);
const selectedBuildingId = ref(null);

const defaultCameraPos = ref(readStoredVector("cameraPos", [-60, 70, 210]));
const defaultCameraTarget = ref(readStoredVector("cameraTarget", [0, 0, 0]));

const cameraNearLabel = computed(() => cameraNear.value.toFixed(1));
const exposureLabel = computed(() => exposure.value.toFixed(2));
const wallOpacityLabel = computed(() => wallOpacity.value.toFixed(1));
const scanSpeedLabel = computed(() => scanSpeed.value.toFixed(2));
const scanWidthLabel = computed(() => scanWidth.value.toFixed(2));
const scanIntervalLabel = computed(() => scanInterval.value.toFixed(1));

let renderer;
let labelRenderer;
let scene;
let camera;
let controls;
let animationFrame = 0;
let wallUniforms = null;
const loader = new GLTFLoader();
const outsideSceneGroup = new THREE.Group();
const interactiveBuildings = new Map();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let outsideModelsFinished = 0;
let outsideEdgeShadow = null;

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

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...defaultCameraTarget.value);
  controls.update();

  scene.add(outsideSceneGroup);
  addLights();
  loadEnvironment();
  loadOutsideModels();
  if (enableWall) {
    loadWall("/wall.glb");
  }

  window.addEventListener("resize", resizeScene);
  renderer.domElement.addEventListener("pointermove", handlePointerMove);
  renderer.domElement.addEventListener("pointerleave", handlePointerLeave);
  renderer.domElement.addEventListener("click", handleSceneClick);
  animate();
}

function initLabelRenderer() {
  labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(sceneRoot.value.clientWidth, sceneRoot.value.clientHeight);
  labelRenderer.domElement.className = "building-label-layer";
  sceneRoot.value.appendChild(labelRenderer.domElement);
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

function createBuildingGlow(bounds) {
  const glowGroup = new THREE.Group();
  const layout = createGlowBandLayout(bounds, {
    spread: 6,
    groundHeight: 1.9,
    groundLift: 0.18,
  });
  const materials = [];

  function createBandMaterial(band) {
    const axisIndex = band.axis === "x" ? 0 : 2;
    const halfThickness = band.axis === "x"
      ? band.size.x * 0.5
      : band.size.z * 0.5;

    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color("#19bbff") },
        uOpacity: { value: 0 },
        uAxisIndex: { value: axisIndex },
        uInnerSign: { value: band.innerSign },
        uHalfThickness: { value: halfThickness },
      },
      vertexShader: `
        varying vec3 vLocalPosition;

        void main() {
          vLocalPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uAxisIndex;
        uniform float uInnerSign;
        uniform float uHalfThickness;
        varying vec3 vLocalPosition;

        float getAxisValue(vec3 point, float axisIndex) {
          if (axisIndex < 0.5) return point.x;
          if (axisIndex < 1.5) return point.y;
          return point.z;
        }

        void main() {
          float axisValue = getAxisValue(vLocalPosition, uAxisIndex);
          float outwardProgress = clamp(
            (uHalfThickness - (axisValue * uInnerSign)) / (uHalfThickness * 2.0),
            0.0,
            1.0
          );

          float alpha = pow(1.0 - outwardProgress, 1.85) * uOpacity;

          if (alpha <= 0.001) {
            discard;
          }

          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });

    materials.push(material);
    return material;
  }

  function createBandMesh(band) {
    const geometry = new THREE.BoxGeometry(
      Math.max(band.size.x, 0.1),
      Math.max(band.size.y, 0.1),
      Math.max(band.size.z, 0.1),
    );

    const mesh = new THREE.Mesh(
      geometry,
      createBandMaterial(band),
    );
    mesh.position.copy(band.center);
    mesh.renderOrder = 5;
    return mesh;
  }

  [...layout.verticalBands, ...layout.groundBands].forEach((band) => {
    glowGroup.add(createBandMesh(band));
  });

  const { size, center } = createGlowDimensions(bounds, 1.01);
  const topGlowMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color("#16b3ff") },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;

      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        vec2 centeredUv = vUv - 0.5;
        float dist = length(centeredUv * vec2(1.0, 0.75));
        float glow = smoothstep(0.7, 0.0, dist);
        float alpha = glow * uOpacity;

        if (alpha <= 0.001) {
          discard;
        }

        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  materials.push(topGlowMaterial);

  const topGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.max(size.x, 1), Math.max(size.z, 1)),
    topGlowMaterial,
  );
  topGlow.rotation.x = -Math.PI / 2;
  topGlow.position.set(center.x, bounds.min.y + 0.22, center.z);
  topGlow.renderOrder = 5;

  glowGroup.add(topGlow);
  glowGroup.visible = false;
  glowGroup.renderOrder = 5;
  glowGroup.userData.highlightState = BUILDING_HIGHLIGHT.IDLE;
  glowGroup.userData.materials = materials;
  glowGroup.userData.topGlowMaterial = topGlowMaterial;
  return glowGroup;
}

function registerInteractiveBuilding(definition, model) {
  model.userData.buildingId = definition.id;
  model.updateWorldMatrix(true, true);

  const bounds = new THREE.Box3().setFromObject(model);
  if (bounds.isEmpty()) return;

  const labelObject = createBuildingLabel(definition, model, bounds);
  const glowMesh = createBuildingGlow(bounds);

  interactiveBuildings.set(definition.id, {
    ...definition,
    group: model,
    bounds,
    labelObject,
    glowMesh,
  });

  model.add(labelObject);
  scene.add(glowMesh);
  applyBuildingHighlightState();
}

function applyGlowStyle(building, state) {
  const { glowMesh } = building;
  const materials = glowMesh.userData.materials;
  const topGlowMaterial = glowMesh.userData.topGlowMaterial;

  glowMesh.userData.highlightState = state;

  if (state === BUILDING_HIGHLIGHT.IDLE) {
    glowMesh.visible = false;
    glowMesh.scale.setScalar(1);
    materials.forEach((material) => {
      material.uniforms.uOpacity.value = 0;
    });
    return;
  }

  const style = state === BUILDING_HIGHLIGHT.SELECTED
    ? SELECTED_GLOW_STYLE
    : HOVER_GLOW_STYLE;

  glowMesh.visible = true;
  glowMesh.scale.setScalar(style.scale);
  materials.forEach((material) => {
    material.uniforms.uOpacity.value = style.shellOpacity;
  });
  topGlowMaterial.uniforms.uOpacity.value = style.baseOpacity;
}

function applyBuildingHighlightState() {
  interactiveBuildings.forEach((building, buildingId) => {
    const state = resolveBuildingHighlight({
      buildingId,
      hoveredBuildingId: hoveredBuildingId.value,
      selectedBuildingId: selectedBuildingId.value,
    });

    applyGlowStyle(building, state);
  });
}

function updatePointerFromEvent(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function findBuildingIdFromEvent(event) {
  updatePointerFromEvent(event);
  raycaster.setFromCamera(pointer, camera);

  const intersections = raycaster.intersectObjects(outsideSceneGroup.children, true);
  const hitRoot = intersections.length
    ? resolveInteractiveBuildingRoot(intersections[0].object)
    : null;

  return hitRoot?.userData?.buildingId ?? null;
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

function handleSceneClick(event) {
  const buildingId = findBuildingIdFromEvent(event);
  if (selectedBuildingId.value === buildingId) return;

  selectedBuildingId.value = buildingId;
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
  if (wallUniforms) {
    wallUniforms.uTime.value += 0.016;
  }

  const pulse = 0.85 + Math.sin(performance.now() * 0.006) * 0.15;
  interactiveBuildings.forEach((building) => {
    if (building.glowMesh.userData.highlightState !== BUILDING_HIGHLIGHT.SELECTED) return;

    const materials = building.glowMesh.userData.materials;
    const topGlowMaterial = building.glowMesh.userData.topGlowMaterial;

    materials.forEach((material) => {
      material.uniforms.uOpacity.value = SELECTED_GLOW_STYLE.shellOpacity * pulse;
    });
    topGlowMaterial.uniforms.uOpacity.value = SELECTED_GLOW_STYLE.baseOpacity * pulse;
  });

  controls?.update();
  renderer.render(scene, camera);
  labelRenderer?.render(scene, camera);
}

function resizeScene() {
  if (!sceneRoot.value || !renderer || !camera) return;
  const { clientWidth, clientHeight } = sceneRoot.value;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
  labelRenderer?.setSize(clientWidth, clientHeight);
}

function disposeScene() {
  cancelAnimationFrame(animationFrame);
  window.removeEventListener("resize", resizeScene);
  renderer?.domElement?.removeEventListener("pointermove", handlePointerMove);
  renderer?.domElement?.removeEventListener("pointerleave", handlePointerLeave);
  renderer?.domElement?.removeEventListener("click", handleSceneClick);
  controls?.dispose();
  interactiveBuildings.clear();
  hoveredBuildingId.value = null;
  selectedBuildingId.value = null;
  scene?.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry?.dispose();
    if (Array.isArray(object.material)) {
      object.material.forEach((material) => material.dispose());
    } else {
      object.material?.dispose();
    }
  });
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
    <DashboardHud />

    <button
      class="logout-chip"
      type="button"
      @click="$emit('logout')"
    >
      退出登录
    </button>

    <div
      v-show="!guiCollapsed"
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
  .logout-chip {
    top: 88px;
    right: 16px;
  }
}

@media (max-width: 720px) {
  .logout-chip {
    top: 84px;
    min-height: 34px;
    padding: 0 14px;
    font-size: 12px;
  }
}
</style>
