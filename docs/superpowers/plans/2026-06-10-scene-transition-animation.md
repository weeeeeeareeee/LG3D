# Scene Transition Animation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add configurable animated transitions between the outdoor campus and the shared `prisonhouse` inside scene, with three selectable effects in the existing model controls panel.

**Architecture:** Keep one shared transition engine inside `TwinDashboardView.vue`. Building entry and return-to-campus both call the same transition function, while the selected mode (`push-fade`, `fade`, `scan`) only changes how overlay and camera motion are expressed. Reuse the existing `sceneMode` switching, but delay the actual mode flip until mid-transition.

**Tech Stack:** Vue 3 `<script setup>`, Three.js camera controls, DOM/CSS transition overlay, Node test runner source assertions

---

### Task 1: Lock unified transition engine behavior with failing source tests

**Files:**
- Modify: `src/components/twin/TwinDashboardView.defaults.test.js`
- Test: `src/components/twin/TwinDashboardView.defaults.test.js`

- [ ] **Step 1: Write the failing test**

```js
test("TwinDashboardView exposes configurable scene transition modes and parameters", () => {
  assert.match(twinDashboardViewSource, /const SCENE_TRANSITION_MODES = \["push-fade", "fade", "scan"\];/);
  assert.match(twinDashboardViewSource, /const sceneTransitionMode = ref\("push-fade"\);/);
  assert.match(twinDashboardViewSource, /const sceneTransitionDurationMs = ref\(/);
  assert.match(twinDashboardViewSource, /const sceneTransitionOverlayIntensity = ref\(/);
  assert.match(twinDashboardViewSource, /const sceneTransitionPushDistance = ref\(/);
  assert.match(twinDashboardViewSource, /const sceneTransitionScanWidth = ref\(/);
});

test("TwinDashboardView routes entering and leaving scenes through one transition engine", () => {
  assert.match(twinDashboardViewSource, /async function runSceneTransition\(targetMode, options = \{\}\)/);
  assert.match(twinDashboardViewSource, /await runSceneTransition\("inside", \{ buildingId \}\);/);
  assert.match(twinDashboardViewSource, /await runSceneTransition\("outside"\);/);
});

test("TwinDashboardView renders transition controls and an animated overlay", () => {
  assert.match(twinDashboardViewSource, /场景切换动画/);
  assert.match(twinDashboardViewSource, /v-model="sceneTransitionMode"/);
  assert.match(twinDashboardViewSource, /scene-transition-overlay/);
  assert.match(twinDashboardViewSource, /scene-transition-overlay--scan/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: FAIL because unified transition state, controls, and overlay do not exist yet.

- [ ] **Step 3: Write minimal implementation**

```js
// No production code in this task. Move on after the test fails for the expected reasons.
```

- [ ] **Step 4: Run test to verify it still fails only for the new behavior**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: Existing tests remain green while the new transition-animation tests stay red.

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "test: cover configurable scene transition animations"
```

### Task 2: Add shared transition state, camera timing, and overlay data

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Test: `src/components/twin/TwinDashboardView.defaults.test.js`

- [ ] **Step 1: Write the failing test**

```js
test("TwinDashboardView stores transition timing and overlay state for animated scene switches", () => {
  assert.match(twinDashboardViewSource, /const isSceneTransitionActive = ref\(false\);/);
  assert.match(twinDashboardViewSource, /const sceneTransitionProgress = ref\(0\);/);
  assert.match(twinDashboardViewSource, /const sceneTransitionTargetMode = ref\(null\);/);
  assert.match(twinDashboardViewSource, /const sceneTransitionOverlayStyle = computed\(\(\) =>/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: FAIL until transition runtime state is implemented.

- [ ] **Step 3: Write minimal implementation**

```js
const SCENE_TRANSITION_MODES = ["push-fade", "fade", "scan"];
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

const sceneTransitionOverlayStyle = computed(() => ({
  "--transition-progress": `${sceneTransitionProgress.value}`,
  "--transition-opacity": `${sceneTransitionOverlayIntensity.value}`,
  "--transition-scan-width": `${sceneTransitionScanWidth.value}`,
  "--transition-scan-speed": `${sceneTransitionScanSpeed.value}`,
}));
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: Transition-state assertions pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "feat: add shared scene transition state"
```

### Task 3: Route inside entry and return through the shared transition engine

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Test: `src/components/twin/TwinDashboardView.defaults.test.js`

- [ ] **Step 1: Write the failing test**

```js
test("TwinDashboardView delays sceneMode switching until the transition engine runs", () => {
  assert.match(twinDashboardViewSource, /async function runSceneTransition\(targetMode, options = \{\}\)/);
  assert.match(twinDashboardViewSource, /if \(sceneTransitionProgress\.value >= 0\.5 && !sceneTransitionState\.switchApplied\)/);
  assert.match(twinDashboardViewSource, /sceneMode\.value = targetMode;/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: FAIL until the transition flow controls the actual scene flip.

- [ ] **Step 3: Write minimal implementation**

```js
async function runSceneTransition(targetMode, options = {}) {
  if (isSceneTransitionActive.value || sceneMode.value === targetMode) return;
  sceneTransitionTargetMode.value = targetMode;
  sceneTransitionProgress.value = 0;
  isSceneTransitionActive.value = true;
  sceneTransitionState.switchApplied = false;
  sceneTransitionState.buildingId = options.buildingId ?? null;
}

async function enterInsideScene(buildingId) {
  if (!buildingId || sceneMode.value === "inside") return;
  await ensureInsideSceneLoaded();
  await runSceneTransition("inside", { buildingId });
}

async function returnToOutsideScene() {
  if (sceneMode.value !== "inside") return;
  await runSceneTransition("outside");
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: PASS for unified transition-entry assertions.

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "feat: unify scene entry and exit transitions"
```

### Task 4: Add animated overlay, per-mode visuals, and model control parameters

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Test: `src/components/twin/TwinDashboardView.defaults.test.js`

- [ ] **Step 1: Write the failing test**

```js
test("TwinDashboardView exposes scene transition animation controls in the model panel", () => {
  assert.match(twinDashboardViewSource, /<h3>场景切换动画<\/h3>/);
  assert.match(twinDashboardViewSource, /<select[\s\S]*v-model="sceneTransitionMode"/);
  assert.match(twinDashboardViewSource, /推进距离/);
  assert.match(twinDashboardViewSource, /扫描宽度/);
  assert.match(twinDashboardViewSource, /暗场强度/);
});

test("TwinDashboardView renders a scene transition overlay layer above the scene", () => {
  assert.match(twinDashboardViewSource, /class="scene-transition-overlay"/);
  assert.match(twinDashboardViewSource, /:class="`scene-transition-overlay--\$\{sceneTransitionMode\}`"/);
  assert.match(twinDashboardViewSource, /:style="sceneTransitionOverlayStyle"/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: FAIL until the controls and overlay markup exist.

- [ ] **Step 3: Write minimal implementation**

```js
// Add a new "场景切换动画" group to the existing control panel with:
// - a select bound to sceneTransitionMode
// - sliders for duration, overlay intensity, ease power, scan width, scan speed, push distance, push height

// Add overlay markup:
// <div
//   class="scene-transition-overlay"
//   :class="`scene-transition-overlay--${sceneTransitionMode}`"
//   :style="sceneTransitionOverlayStyle"
// />
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: PASS for control-panel and overlay assertions.

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "feat: add configurable scene transition controls"
```

### Task 5: Drive transition progress in the animation loop and verify the build

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Modify: `src/components/twin/TwinDashboardView.defaults.test.js`
- Doc: `docs/superpowers/specs/2026-06-10-scene-transition-animation-design.md`
- Doc: `docs/superpowers/plans/2026-06-10-scene-transition-animation.md`

- [ ] **Step 1: Run the targeted regression test**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: PASS

- [ ] **Step 2: Run the full test suite**

Run: `node --test`
Expected: PASS with 0 failures

- [ ] **Step 3: Run the production build**

Run: `npm run build`
Expected: build succeeds

- [ ] **Step 4: Manually verify the local app**

Run: Open `http://localhost:5173`
Expected:
- `push-fade` visibly pushes the camera and darkens before switching
- `fade` performs a clean fade-out/fade-in switch
- `scan` shows a scanning transition
- Entering and returning both use the selected mode and shared parameters

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js docs/superpowers/specs/2026-06-10-scene-transition-animation-design.md docs/superpowers/plans/2026-06-10-scene-transition-animation.md
git commit -m "feat: add configurable scene transition animations"
```
