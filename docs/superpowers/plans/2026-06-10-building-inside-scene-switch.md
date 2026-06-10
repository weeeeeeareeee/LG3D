# Building Inside Scene Switch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let users click any outdoor building to enter the shared `prisonhouse` inside scene, then return to the outdoor campus with one button.

**Architecture:** Keep the feature inside `TwinDashboardView.vue` by adding a light `sceneMode` state plus a dedicated `insideSceneGroup`. Outdoor interaction stays active only in `outside` mode. The inside model is lazy-loaded once, reused after first load, and toggled via scene-group visibility plus camera resets.

**Tech Stack:** Vue 3 `<script setup>`, Three.js scene groups, GLTF preload store, Node test runner source assertions

---

### Task 1: Lock the intended scene-switch behavior with failing source tests

**Files:**
- Modify: `src/components/twin/TwinDashboardView.defaults.test.js`
- Test: `src/components/twin/TwinDashboardView.defaults.test.js`

- [ ] **Step 1: Write the failing test**

```js
test("TwinDashboardView can switch between outside and prisonhouse inside scenes", () => {
  assert.match(twinDashboardViewSource, /const sceneMode = ref\("outside"\);/);
  assert.match(twinDashboardViewSource, /const insideSceneGroup = new THREE\.Group\(\);/);
  assert.match(twinDashboardViewSource, /const INSIDE_PRISONHOUSE_URL = "\/glb\/inside\/prisonhouse\.glb";/);
});

test("TwinDashboardView enters the prisonhouse scene from building clicks and exposes a return action", () => {
  assert.match(twinDashboardViewSource, /function enterInsideScene\(/);
  assert.match(twinDashboardViewSource, /loadModel\(INSIDE_PRISONHOUSE_URL/);
  assert.match(twinDashboardViewSource, /const buildingId = findBuildingIdFromEvent\(event\);/);
  assert.match(twinDashboardViewSource, /enterInsideScene\(buildingId\)/);
  assert.match(twinDashboardViewSource, /返回园区/);
});

test("TwinDashboardView disables outdoor hover and selection while inside the prisonhouse scene", () => {
  assert.match(twinDashboardViewSource, /if \(sceneMode\.value !== "outside"\) return null;/);
  assert.match(twinDashboardViewSource, /if \(sceneMode\.value === "inside"\) \{\s+return;\s+\}/);
  assert.match(twinDashboardViewSource, /outsideSceneGroup\.visible = sceneMode\.value === "outside";/);
  assert.match(twinDashboardViewSource, /deviceSceneGroup\.visible = sceneMode\.value === "outside";/);
  assert.match(twinDashboardViewSource, /insideSceneGroup\.visible = sceneMode\.value === "inside";/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: FAIL because `sceneMode`, `insideSceneGroup`, `enterInsideScene`, and the return button do not exist yet.

- [ ] **Step 3: Write minimal implementation**

```js
// No production code in this task. Move to Task 2 after the test fails for the expected reasons.
```

- [ ] **Step 4: Run test to verify it still fails only for the new behavior**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: Existing tests stay green, new scene-switch tests stay red.

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "test: cover building inside scene switching"
```

### Task 2: Add inside-scene state, lazy model loading, and scene visibility switching

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Test: `src/components/twin/TwinDashboardView.defaults.test.js`

- [ ] **Step 1: Write the failing test for implementation details if Task 1 did not already cover them**

```js
test("TwinDashboardView reuses a dedicated inside scene group for the prisonhouse model", () => {
  assert.match(twinDashboardViewSource, /let insideSceneModel = null;/);
  assert.match(twinDashboardViewSource, /function ensureInsideSceneLoaded\(\)/);
  assert.match(twinDashboardViewSource, /insideSceneGroup\.add\(model\)/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: FAIL because inside-scene loading helpers are not implemented yet.

- [ ] **Step 3: Write minimal implementation**

```js
const INSIDE_PRISONHOUSE_URL = "/glb/inside/prisonhouse.glb";
const sceneMode = ref("outside");
const sceneRootVisible = computed(() => sceneMode.value === "outside");
const insideSceneGroup = new THREE.Group();
let insideSceneModel = null;
let insideSceneLoadPromise = null;

function syncSceneVisibility() {
  const isOutside = sceneMode.value === "outside";
  outsideSceneGroup.visible = isOutside;
  deviceSceneGroup.visible = isOutside;
  insideSceneGroup.visible = !isOutside;
  pathRecordingGround.visible = isOutside && isRecordingPath.value;
  if (outsideEdgeShadow) {
    outsideEdgeShadow.visible = isOutside;
  }
}

function ensureInsideSceneLoaded() {
  if (insideSceneModel) {
    return Promise.resolve(insideSceneModel);
  }
  if (insideSceneLoadPromise) {
    return insideSceneLoadPromise;
  }

  insideSceneLoadPromise = new Promise((resolve, reject) => {
    loadModel(INSIDE_PRISONHOUSE_URL, [0, 0, 0], 1, insideSceneGroup, (error, model) => {
      insideSceneLoadPromise = null;
      if (error || !model) {
        reject(error ?? new Error("Failed to load inside scene"));
        return;
      }
      insideSceneModel = model;
      resolve(model);
    });
  });

  return insideSceneLoadPromise;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: The inside-scene structure assertions now pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "feat: add prisonhouse inside scene state"
```

### Task 3: Wire building clicks into entering and leaving the inside scene

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Test: `src/components/twin/TwinDashboardView.defaults.test.js`

- [ ] **Step 1: Write the failing test**

```js
test("TwinDashboardView uses building clicks to enter the inside scene and a button to return outside", () => {
  assert.match(twinDashboardViewSource, /async function enterInsideScene\(buildingId\)/);
  assert.match(twinDashboardViewSource, /function returnToOutsideScene\(\)/);
  assert.match(twinDashboardViewSource, /const buildingId = findBuildingIdFromEvent\(event\);/);
  assert.match(twinDashboardViewSource, /await enterInsideScene\(buildingId\);/);
  assert.match(twinDashboardViewSource, /v-if="sceneMode === 'inside'"/);
  assert.match(twinDashboardViewSource, /@click="returnToOutsideScene"/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: FAIL because building clicks still stop after device selection logic and there is no inside return control yet.

- [ ] **Step 3: Write minimal implementation**

```js
async function enterInsideScene(buildingId) {
  if (!buildingId || sceneMode.value === "inside") return;
  hoveredBuildingId.value = null;
  clearHoveredOutlineObjects();
  clearSelectedDevice();
  setPathRecordingEnabled(false);
  await ensureInsideSceneLoaded();
  sceneMode.value = "inside";
  syncSceneVisibility();
  camera.position.set(0, 18, 38);
  controls.target.set(0, 8, 0);
  controls.update();
}

function returnToOutsideScene() {
  if (sceneMode.value !== "inside") return;
  sceneMode.value = "outside";
  syncSceneVisibility();
  resetCamera();
}

async function handleScenePointerDown(event) {
  // existing guards...
  if (sceneMode.value === "inside") {
    return;
  }
  if (!isRecordingPath.value) {
    const deviceId = findDeviceIdFromEvent(event);
    if (toggleDeviceSelection(deviceId)) {
      event.preventDefault();
      event.stopImmediatePropagation();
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
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: PASS for building-click entry and return-button assertions.

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "feat: enter prisonhouse from building clicks"
```

### Task 4: Disable outdoor-only hover, cursor, and recording affordances while inside

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Test: `src/components/twin/TwinDashboardView.defaults.test.js`

- [ ] **Step 1: Write the failing test**

```js
test("TwinDashboardView restricts hover and outdoor cursor affordances to outside mode", () => {
  assert.match(twinDashboardViewSource, /function findBuildingIdFromEvent\(event\) \{\s+if \(sceneMode\.value !== "outside"\) return null;/);
  assert.match(twinDashboardViewSource, /function handlePointerMove\(event\) \{\s+if \(sceneMode\.value === "inside"\) \{/);
  assert.match(twinDashboardViewSource, /clearHoveredOutlineObjects\(\);/);
  assert.match(twinDashboardViewSource, /updateSceneCursor\(""\);/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: FAIL until hover logic explicitly branches on `sceneMode`.

- [ ] **Step 3: Write minimal implementation**

```js
function findBuildingIdFromEvent(event) {
  if (sceneMode.value !== "outside") return null;
  if (isRecordingPath.value) return null;
  // existing raycast...
}

function handlePointerMove(event) {
  if (sceneMode.value === "inside") {
    hoveredBuildingId.value = null;
    clearHoveredOutlineObjects();
    updateSceneCursor("");
    return;
  }
  // existing outside-mode hover logic...
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/components/twin/TwinDashboardView.defaults.test.js`
Expected: PASS for the hover gating assertions.

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js
git commit -m "feat: gate outdoor hover behavior by scene mode"
```

### Task 5: Run verification and do one manual browser check

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Modify: `src/components/twin/TwinDashboardView.defaults.test.js`
- Doc: `docs/superpowers/specs/2026-06-10-building-inside-scene-switch-design.md`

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
- Hover still outlines buildings outdoors
- Clicking a building enters `prisonhouse`
- “返回园区” appears inside
- Clicking “返回园区” restores the outdoor scene

- [ ] **Step 5: Commit**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js docs/superpowers/specs/2026-06-10-building-inside-scene-switch-design.md docs/superpowers/plans/2026-06-10-building-inside-scene-switch.md
git commit -m "feat: switch buildings into prisonhouse scene"
```
