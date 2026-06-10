# Hover OutlinePass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current building hover glow shell and bloom pipeline with a hover-only `OutlinePass` effect that clears immediately when the pointer leaves the building or canvas.

**Architecture:** Keep the existing raycaster-based building hover entry points in `TwinDashboardView.vue`, but swap the render path to a single `EffectComposer -> RenderPass -> OutlinePass -> ShaderPass(FXAAShader)` chain. Move outline-target collection into small pure helpers in `buildingSceneUtils.js`, then use source-level regression tests plus focused unit tests to cover the render defaults, helper behavior, and hover-clearing logic without attempting pixel snapshots.

**Tech Stack:** Vue 3, Three.js, Node test runner, Vite

---

### Task 1: Replace the old hover-shell helper tests with outline-mesh helper coverage

**Files:**
- Modify: `src/components/twin/buildingSceneUtils.js`
- Modify: `src/components/twin/buildingSceneUtils.test.js`

- [ ] **Step 1: Write the failing outline helper tests**

Replace the shell-specific assertions in `src/components/twin/buildingSceneUtils.test.js` with tests for collecting outline meshes from a building root.

```js
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import {
  collectOutlineMeshes,
  getLabelAnchorPosition,
  resolveInteractiveBuildingRoot,
} from "./buildingSceneUtils.js";

test("collectOutlineMeshes returns every mesh under the interactive building root", () => {
  const root = new THREE.Group();
  root.userData.buildingId = "building-a";

  const shell = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  const nestedGroup = new THREE.Group();
  const nestedMesh = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());

  nestedGroup.add(nestedMesh);
  root.add(shell);
  root.add(nestedGroup);

  assert.deepEqual(collectOutlineMeshes(root), [shell, nestedMesh]);
});

test("collectOutlineMeshes ignores non-mesh descendants and missing roots", () => {
  const root = new THREE.Group();
  root.userData.buildingId = "building-b";
  root.add(new THREE.Group());

  assert.deepEqual(collectOutlineMeshes(root), []);
  assert.deepEqual(collectOutlineMeshes(null), []);
});
```

- [ ] **Step 2: Run the helper tests to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/buildingSceneUtils.test.js"`
Expected: FAIL because `collectOutlineMeshes()` does not exist and the test file still imports shell helpers.

- [ ] **Step 3: Implement the minimal outline-mesh helper**

Update `src/components/twin/buildingSceneUtils.js` so it keeps only helpers that still serve the new design and adds the new collector.

```js
import * as THREE from "three";

export function getLabelAnchorPosition(bounds, labelOffset = 0) {
  const center = bounds.getCenter(new THREE.Vector3());
  return new THREE.Vector3(center.x, bounds.max.y + labelOffset, center.z);
}

export function collectOutlineMeshes(root) {
  if (!root) {
    return [];
  }

  const meshes = [];

  root.traverse((object) => {
    if (object.isMesh) {
      meshes.push(object);
    }
  });

  return meshes;
}

export function resolveInteractiveBuildingRoot(object) {
  let current = object;

  while (current) {
    if (current.userData?.buildingId) {
      return current;
    }

    current = current.parent ?? null;
  }

  return null;
}
```

- [ ] **Step 4: Re-run the helper tests**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/buildingSceneUtils.test.js"`
Expected: PASS

- [ ] **Step 5: Commit the helper refactor**

```bash
git add src/components/twin/buildingSceneUtils.js src/components/twin/buildingSceneUtils.test.js
git commit -m "refactor: replace hover shell helpers with outline mesh collector"
```

### Task 2: Replace source-level defaults tests with OutlinePass expectations

**Files:**
- Modify: `src/components/twin/TwinDashboardView.defaults.test.js`

- [ ] **Step 1: Write the failing source regression tests for OutlinePass defaults**

Replace the old hover-shell default test with one that expects the new outline refs and postprocessing imports.

```js
test("TwinDashboardView uses OutlinePass hover defaults instead of shell bloom defaults", () => {
  assert.match(twinDashboardViewSource, /import \\{ OutlinePass \\} from "three\\/addons\\/postprocessing\\/OutlinePass\\.js";/);
  assert.match(twinDashboardViewSource, /const outlineVisibleEdgeColor = ref\\("#4d57fd"\\);/);
  assert.match(twinDashboardViewSource, /const outlineHiddenEdgeColor = ref\\("#8a90f3"\\);/);
  assert.match(twinDashboardViewSource, /const outlineEdgeGlow = ref\\(2\\);/);
  assert.match(twinDashboardViewSource, /const outlineEdgeThickness = ref\\(1\\);/);
  assert.match(twinDashboardViewSource, /const outlineEdgeStrength = ref\\(4\\);/);
  assert.match(twinDashboardViewSource, /const outlinePulsePeriod = ref\\(100\\);/);
  assert.doesNotMatch(twinDashboardViewSource, /hoverShellOffsetRatio/);
  assert.doesNotMatch(twinDashboardViewSource, /UnrealBloomPass/);
});

test("TwinDashboardView renders through EffectComposer and clears outline hover on pointer leave", () => {
  assert.match(twinDashboardViewSource, /effectComposer\\.render\\(\\)/);
  assert.match(twinDashboardViewSource, /outlinePass\\.selectedObjects = \\[\\]/);
  assert.doesNotMatch(twinDashboardViewSource, /renderSceneWithHoverBloom/);
});
```

- [ ] **Step 2: Run the defaults test to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/TwinDashboardView.defaults.test.js"`
Expected: FAIL because `TwinDashboardView.vue` still contains shell and bloom defaults.

- [ ] **Step 3: Keep the existing device and route assertions, but remove obsolete hover-shell expectations**

Edit `src/components/twin/TwinDashboardView.defaults.test.js` so the route-recording, device-selection, HUD, and environment assertions stay intact while only the hover-glow expectations change.

```js
test("TwinDashboardView shows a hand cursor over clickable scene objects", () => {
  assert.match(twinDashboardViewSource, /function setSceneCursor\\(cursor\\)/);
  assert.match(twinDashboardViewSource, /updateSceneCursor\\(deviceId \\|\\| buildingId \\? "pointer" : ""\\)/);
  assert.match(twinDashboardViewSource, /updateSceneCursor\\("crosshair"\\)/);
});
```

- [ ] **Step 4: Re-run the defaults test to confirm it still fails for the new reason**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/TwinDashboardView.defaults.test.js"`
Expected: FAIL on missing `OutlinePass` defaults rather than on unrelated device or route assertions.

- [ ] **Step 5: Commit the source-test update**

```bash
git add src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "test: expect outline hover defaults in twin dashboard"
```

### Task 3: Swap TwinDashboardView to a single OutlinePass hover render chain

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Reuse: `src/components/twin/buildingSceneUtils.js`

- [ ] **Step 1: Add the failing render-chain implementation by importing the new pass and removing the old imports**

Update the postprocessing imports near the top of `src/components/twin/TwinDashboardView.vue`.

```js
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutlinePass } from "three/addons/postprocessing/OutlinePass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
```

Remove these imports in the same edit:

```js
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
```

- [ ] **Step 2: Add the new outline state refs and composer handles**

Replace the old shell and bloom refs with the new outline refs in `TwinDashboardView.vue`.

```js
const outlineVisibleEdgeColor = ref("#4d57fd");
const outlineHiddenEdgeColor = ref("#8a90f3");
const outlineEdgeGlow = ref(2);
const outlineEdgeThickness = ref(1);
const outlineEdgeStrength = ref(4);
const outlinePulsePeriod = ref(100);

const outlineVisibleEdgeColorLabel = computed(() => outlineVisibleEdgeColor.value);
const outlineHiddenEdgeColorLabel = computed(() => outlineHiddenEdgeColor.value);
const outlineEdgeGlowLabel = computed(() => outlineEdgeGlow.value.toFixed(1));
const outlineEdgeThicknessLabel = computed(() => outlineEdgeThickness.value.toFixed(1));
const outlineEdgeStrengthLabel = computed(() => outlineEdgeStrength.value.toFixed(1));
const outlinePulsePeriodLabel = computed(() => outlinePulsePeriod.value.toFixed(0));

let effectComposer;
let outlinePass;
let effectFXAA;
```

- [ ] **Step 3: Implement the minimal composer setup**

Replace `initPostProcessing()` with a single-chain composer setup.

```js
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
  effectFXAA.uniforms.resolution.value.set(1 / width, 1 / height);
  effectComposer.addPass(effectFXAA);
}
```

- [ ] **Step 4: Add the hover-target setter that writes to OutlinePass**

Add focused helpers in `TwinDashboardView.vue`.

```js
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
```

- [ ] **Step 5: Rewire pointer hover to use the outline setter**

Update `handlePointerMove()` and `handlePointerLeave()` so they still use the current building-id optimization while driving `OutlinePass`.

```js
function handlePointerMove(event) {
  const buildingId = findBuildingIdFromPointerEvent(event);

  if (hoveredBuildingId.value === buildingId) {
    return;
  }

  hoveredBuildingId.value = buildingId;

  if (!buildingId) {
    clearHoveredOutlineObjects();
    return;
  }

  const building = interactiveBuildings.get(buildingId);
  setHoveredOutlineObjects(building?.root ?? null);
}

function handlePointerLeave() {
  if (hoveredBuildingId.value === null) {
    return;
  }

  hoveredBuildingId.value = null;
  clearHoveredOutlineObjects();
  updateSceneCursor("");
}
```

- [ ] **Step 6: Replace the old render branch with composer-first rendering**

Update the animation loop and delete the bloom-specific branch.

```js
function animate() {
  animationFrame = requestAnimationFrame(animate);
  const deltaSeconds = Math.min(deviceAnimationClock.getDelta(), 0.05);

  // keep the existing device path and camera follow logic here

  controls?.update();
  syncSelectedDeviceHudPosition();

  if (effectComposer) {
    effectComposer.render();
  } else {
    renderer.render(scene, camera);
  }

  labelRenderer?.render(scene, camera);
}
```

Delete `renderSceneWithHoverBloom()` entirely in the same change.

- [ ] **Step 7: Re-run the source defaults test**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/TwinDashboardView.defaults.test.js"`
Expected: PASS

- [ ] **Step 8: Commit the render-chain replacement**

```bash
git add src/components/twin/TwinDashboardView.vue
git commit -m "feat: replace hover bloom shells with outline composer"
```

### Task 4: Rework control-panel fields, resize handling, and disposal for OutlinePass

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`

- [ ] **Step 1: Write the failing source assertion for resize-safe FXAA handling**

Add one more regression to `src/components/twin/TwinDashboardView.defaults.test.js`.

```js
test("TwinDashboardView updates outline and FXAA sizing on resize", () => {
  assert.match(twinDashboardViewSource, /effectComposer\\?\\.setSize\\(clientWidth, clientHeight\\)/);
  assert.match(twinDashboardViewSource, /outlinePass\\?\\.setSize\\(clientWidth, clientHeight\\)/);
  assert.match(twinDashboardViewSource, /effectFXAA\\.uniforms\\.resolution\\.value\\.set\\(1 \\/ clientWidth, 1 \\/ clientHeight\\)/);
});
```

- [ ] **Step 2: Run the defaults test to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/TwinDashboardView.defaults.test.js"`
Expected: FAIL because resize still references bloom composers.

- [ ] **Step 3: Replace the old hover controls with outline controls**

Update the control refs and template bindings in `TwinDashboardView.vue`.

```vue
<h3>悬浮描边</h3>
<div class="color-field">
  <label>可见边缘:</label>
  <input v-model="outlineVisibleEdgeColor" type="color">
</div>
<div class="color-field">
  <label>遮挡边缘:</label>
  <input v-model="outlineHiddenEdgeColor" type="color">
</div>
<div class="control-field">
  <label>发光强度: {{ outlineEdgeGlowLabel }}</label>
  <input v-model.number="outlineEdgeGlow" type="range" min="0" max="5" step="0.1">
</div>
<div class="control-field">
  <label>边缘厚度: {{ outlineEdgeThicknessLabel }}</label>
  <input v-model.number="outlineEdgeThickness" type="range" min="1" max="5" step="0.1">
</div>
<div class="control-field">
  <label>边缘强度: {{ outlineEdgeStrengthLabel }}</label>
  <input v-model.number="outlineEdgeStrength" type="range" min="1" max="10" step="0.1">
</div>
<div class="control-field">
  <label>脉冲周期: {{ outlinePulsePeriodLabel }}</label>
  <input v-model.number="outlinePulsePeriod" type="range" min="0" max="200" step="1">
</div>
```

- [ ] **Step 4: Update the resize and watcher logic**

Replace the old bloom watcher and resize code in `TwinDashboardView.vue`.

```js
function resizeScene() {
  if (!sceneRoot.value || !renderer || !camera) {
    return;
  }

  const { clientWidth, clientHeight } = sceneRoot.value;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
  effectComposer?.setSize(clientWidth, clientHeight);
  outlinePass?.setSize(clientWidth, clientHeight);
  if (effectFXAA) {
    effectFXAA.uniforms.resolution.value.set(1 / clientWidth, 1 / clientHeight);
  }
  labelRenderer?.setSize(clientWidth, clientHeight);
}

watch(
  [outlineVisibleEdgeColor, outlineHiddenEdgeColor, outlineEdgeGlow, outlineEdgeThickness, outlineEdgeStrength, outlinePulsePeriod],
  () => {
    if (!outlinePass) {
      return;
    }

    outlinePass.visibleEdgeColor.set(outlineVisibleEdgeColor.value);
    outlinePass.hiddenEdgeColor.set(outlineHiddenEdgeColor.value);
    outlinePass.edgeGlow = outlineEdgeGlow.value;
    outlinePass.edgeThickness = outlineEdgeThickness.value;
    outlinePass.edgeStrength = outlineEdgeStrength.value;
    outlinePass.pulsePeriod = outlinePulsePeriod.value;
  },
);
```

- [ ] **Step 5: Update scene disposal for the new postprocessing objects**

Replace the bloom disposal block in `disposeScene()`.

```js
clearHoveredOutlineObjects();
outlinePass?.dispose?.();
effectComposer?.dispose();
renderer?.dispose();
renderer?.domElement?.remove();
```

Also remove disposal lines for `bloomPass`, `finalBlendPass`, `finalOutputPass`, `bloomComposer`, and `finalComposer`.

- [ ] **Step 6: Re-run the defaults test**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/TwinDashboardView.defaults.test.js"`
Expected: PASS

- [ ] **Step 7: Commit the panel and resize changes**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "feat: add outline hover controls and resize handling"
```

### Task 5: Run the focused verification suite and the production build

**Files:**
- No new files required

- [ ] **Step 1: Run the focused twin-scene tests**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/buildingSceneUtils.test.js src/components/twin/buildingHighlightState.test.js src/components/twin/TwinDashboardView.defaults.test.js"`
Expected: PASS

- [ ] **Step 2: Run the full Node test suite if the focused tests pass**

Run: `pwsh -NoProfile -Command "node --test"`
Expected: PASS

- [ ] **Step 3: Run the production build**

Run: `pwsh -NoProfile -Command "npm run build"`
Expected: PASS

- [ ] **Step 4: Manually verify the live scene on the existing dev server**

Check these behaviors in `http://localhost:5173`:

```text
- hovering a building shows an OutlinePass edge highlight
- moving onto empty ground clears the highlight immediately
- leaving the canvas clears the highlight immediately
- the cursor still shows pointer over clickable buildings and devices
- building labels still render above the scene
- route recording and selected-device HUD still behave as before
- resizing the page does not leave the outline offset or blurry
```

- [ ] **Step 5: Record any follow-up issues instead of widening scope**

If the outline hugs too many nested meshes or needs per-building filtering, note that in the handoff rather than extending the first implementation pass.
