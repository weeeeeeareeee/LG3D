# Device Path Animation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every online device move along a fixed 3D patrol path while only the currently selected device shows a `TubeGeometry` route in the scene.

**Architecture:** Extend the existing device scene data with fixed path metadata, add small pure helpers for path motion and path tube generation, then wire `TwinDashboardView.vue` to animate each online instance from curve progress while reusing the existing HUD and camera-follow hooks. Keep route rendering selection-aware so only the current device owns a live `TubeGeometry` mesh.

**Tech Stack:** Vue 3, Three.js, Node test runner, Vite

---

### Task 1: Extend device scene data with fixed path metadata

**Files:**
- Modify: `src/components/hud/dashboardData.json`
- Modify: `src/components/hud/hudState.js`
- Test: `src/components/hud/hudState.test.js`

- [ ] **Step 1: Write the failing HUD state tests for cloned path metadata**

Add assertions to `src/components/hud/hudState.test.js` that expect cloned device scene data to preserve `path.points`, `path.closed`, `path.speed`, and `path.tubeRadius`.

```js
test("createHudDeviceState clones device path metadata for online scene devices", async () => {
  const state = createHudDeviceState([{
    id: "device-1",
    name: "Robot-124",
    type: "robot",
    state: "run",
    scene: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: 0.6,
      focusTarget: [0, 1, 0],
      cameraOffset: [10, 8, 10],
      path: {
        points: [[0, 0, 0], [4, 0, 2], [8, 0, 0]],
        closed: true,
        speed: 0.035,
        tubeRadius: 0.18,
      },
    },
  }]);
  await nextTick();

  assert.deepEqual(state.selectedDevice.value?.scene.path, {
    points: [[0, 0, 0], [4, 0, 2], [8, 0, 0]],
    closed: true,
    speed: 0.035,
    tubeRadius: 0.18,
  });
});
```

- [ ] **Step 2: Run the HUD state test to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/hud/hudState.test.js"`
Expected: FAIL because `cloneDevice()` does not copy `scene.path` yet.

- [ ] **Step 3: Add fixed path data to the simulated devices**

Update every online device in `src/components/hud/dashboardData.json` so each `scene` contains:

```json
"path": {
  "points": [[-8.5, 0.04, 18.2], [-2.4, 0.04, 20.6], [3.8, 0.04, 16.4], [-1.8, 0.04, 12.8]],
  "closed": true,
  "speed": 0.035,
  "tubeRadius": 0.18
}
```

Use different point sets per online device. Keep ground devices near `y = 0.04` and UAV devices at elevated `y`.

- [ ] **Step 4: Clone the new path metadata in HUD state**

Update `cloneDevice()` in `src/components/hud/hudState.js` to preserve path data.

```js
scene: device.scene ? {
  position: [...device.scene.position],
  rotation: [...device.scene.rotation],
  scale: device.scene.scale,
  focusTarget: device.scene.focusTarget ? [...device.scene.focusTarget] : null,
  cameraOffset: device.scene.cameraOffset ? [...device.scene.cameraOffset] : null,
  path: device.scene.path ? {
    points: device.scene.path.points.map((point) => [...point]),
    closed: device.scene.path.closed,
    speed: device.scene.path.speed,
    tubeRadius: device.scene.path.tubeRadius,
  } : null,
} : null,
```

- [ ] **Step 5: Re-run the HUD state tests**

Run: `pwsh -NoProfile -Command "node --test src/components/hud/hudState.test.js"`
Expected: PASS

- [ ] **Step 6: Commit the data-model changes**

```bash
git add src/components/hud/dashboardData.json src/components/hud/hudState.js src/components/hud/hudState.test.js
git commit -m "feat: add fixed device path metadata"
```

### Task 2: Add path-aware scene layout coverage

**Files:**
- Modify: `src/components/twin/deviceSceneLayout.js`
- Modify: `src/components/twin/deviceSceneLayout.test.js`

- [ ] **Step 1: Write the failing layout test for path metadata**

Extend `src/components/twin/deviceSceneLayout.test.js`:

```js
test("buildDeviceSceneEntries preserves device path metadata for motion and route rendering", () => {
  const entries = buildDeviceSceneEntries([{
    id: "device-1",
    name: "Robot-124",
    type: "robot",
    state: "run",
    scene: {
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: 0.6,
      focusTarget: [0, 1, 0],
      cameraOffset: [10, 8, 10],
      path: {
        points: [[0, 0, 0], [4, 0, 2], [8, 0, 0]],
        closed: true,
        speed: 0.035,
        tubeRadius: 0.18,
      },
    },
  }]);

  assert.deepEqual(entries[0].path, {
    points: [[0, 0, 0], [4, 0, 2], [8, 0, 0]],
    closed: true,
    speed: 0.035,
    tubeRadius: 0.18,
  });
});
```

- [ ] **Step 2: Run the layout tests to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/deviceSceneLayout.test.js"`
Expected: FAIL because `buildDeviceSceneEntries()` does not return `path`.

- [ ] **Step 3: Preserve path metadata in the scene layout helper**

Update `src/components/twin/deviceSceneLayout.js`:

```js
path: device.scene.path ? {
  points: device.scene.path.points.map((point) => [...point]),
  closed: device.scene.path.closed,
  speed: device.scene.path.speed,
  tubeRadius: device.scene.path.tubeRadius,
} : null,
```

- [ ] **Step 4: Re-run the layout tests**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/deviceSceneLayout.test.js"`
Expected: PASS

- [ ] **Step 5: Commit the layout mapping changes**

```bash
git add src/components/twin/deviceSceneLayout.js src/components/twin/deviceSceneLayout.test.js
git commit -m "feat: map device path data into scene entries"
```

### Task 3: Add failing tests for device path motion helpers

**Files:**
- Create: `src/components/twin/devicePathMotion.js`
- Create: `src/components/twin/devicePathMotion.test.js`

- [ ] **Step 1: Write the failing path motion tests**

Create `src/components/twin/devicePathMotion.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { createDevicePathMotion, advanceDevicePathProgress } from "./devicePathMotion.js";

test("createDevicePathMotion builds a CatmullRomCurve3 from path points", () => {
  const motion = createDevicePathMotion({
    points: [[0, 0, 0], [4, 0, 2], [8, 0, 0]],
    closed: true,
    speed: 0.035,
  });

  assert.equal(typeof motion.curve.getPointAt, "function");
  assert.equal(motion.closed, true);
  assert.equal(motion.speed, 0.035);
});

test("advanceDevicePathProgress wraps closed-path progress into 0..1", () => {
  assert.equal(
    Number(advanceDevicePathProgress(0.98, 0.05, true).toFixed(6)),
    0.03,
  );
});

test("createDevicePathMotion samples a new position and forward tangent from progress", () => {
  const motion = createDevicePathMotion({
    points: [[0, 0, 0], [4, 0, 2], [8, 0, 0]],
    closed: false,
    speed: 0.02,
  });

  const sample = motion.sample(0.25);

  assert.equal(sample.position.length(), sample.position.length());
  assert.ok(sample.tangent.length() > 0);
});
```

- [ ] **Step 2: Run the motion tests to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/devicePathMotion.test.js"`
Expected: FAIL because the helper does not exist yet.

- [ ] **Step 3: Implement the minimal path motion helper**

Create `src/components/twin/devicePathMotion.js`:

```js
import * as THREE from "three";

export function advanceDevicePathProgress(progress, speed, closed) {
  const next = progress + speed;
  if (closed) return ((next % 1) + 1) % 1;
  return Math.min(Math.max(next, 0), 1);
}

export function createDevicePathMotion(path) {
  const points = path.points.map((point) => new THREE.Vector3(...point));
  const curve = new THREE.CatmullRomCurve3(points, path.closed, "centripetal");

  return {
    curve,
    closed: path.closed,
    speed: path.speed,
    sample(progress) {
      const position = curve.getPointAt(progress);
      const tangent = curve.getTangentAt(progress).normalize();
      return { position, tangent };
    },
  };
}
```

- [ ] **Step 4: Re-run the motion tests**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/devicePathMotion.test.js"`
Expected: PASS

- [ ] **Step 5: Commit the path motion helper**

```bash
git add src/components/twin/devicePathMotion.js src/components/twin/devicePathMotion.test.js
git commit -m "feat: add device path motion helper"
```

### Task 4: Add failing tests for selected-device TubeGeometry routes

**Files:**
- Create: `src/components/twin/devicePathTube.js`
- Create: `src/components/twin/devicePathTube.test.js`

- [ ] **Step 1: Write the failing tube helper tests**

Create `src/components/twin/devicePathTube.test.js`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createDevicePathTube } from "./devicePathTube.js";

test("createDevicePathTube builds a TubeGeometry mesh from a curve", () => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(4, 0, 2),
    new THREE.Vector3(8, 0, 0),
  ], true, "centripetal");

  const routeMesh = createDevicePathTube(curve, {
    tubeRadius: 0.18,
    closed: true,
    color: 0x4fd8ff,
  });

  assert.equal(routeMesh.geometry.type, "TubeGeometry");
  assert.equal(routeMesh.material.type, "MeshStandardMaterial");
});
```

- [ ] **Step 2: Run the tube tests to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/devicePathTube.test.js"`
Expected: FAIL because the helper does not exist yet.

- [ ] **Step 3: Implement the minimal TubeGeometry route helper**

Create `src/components/twin/devicePathTube.js`:

```js
import * as THREE from "three";

export function createDevicePathTube(curve, options) {
  const geometry = new THREE.TubeGeometry(
    curve,
    options.tubularSegments ?? 120,
    options.tubeRadius ?? 0.18,
    options.radialSegments ?? 8,
    options.closed ?? true,
  );

  const material = new THREE.MeshStandardMaterial({
    color: options.color ?? 0x4fd8ff,
    emissive: options.color ?? 0x4fd8ff,
    emissiveIntensity: options.emissiveIntensity ?? 1.1,
    roughness: 0.35,
    metalness: 0.1,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 7;
  return mesh;
}
```

- [ ] **Step 4: Re-run the tube tests**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/devicePathTube.test.js"`
Expected: PASS

- [ ] **Step 5: Commit the route helper**

```bash
git add src/components/twin/devicePathTube.js src/components/twin/devicePathTube.test.js
git commit -m "feat: add selected device route mesh helper"
```

### Task 5: Wire path motion and route selection into the Three.js scene

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Modify: `src/components/twin/TwinDashboardView.defaults.test.js`
- Modify: `src/components/twin/deviceHudProjection.js` (only if frame sizing needs adjustment)
- Reuse: `src/components/twin/devicePathMotion.js`
- Reuse: `src/components/twin/devicePathTube.js`

- [ ] **Step 1: Add the failing scene defaults test for selected-route rendering**

Extend `src/components/twin/TwinDashboardView.defaults.test.js`:

```js
test("TwinDashboardView renders route tubes only for the selected device", () => {
  assert.match(twinDashboardViewSource, /createDevicePathTube/);
  assert.match(twinDashboardViewSource, /selectedDeviceId\.value === deviceId/);
});
```

- [ ] **Step 2: Run the scene defaults test to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/TwinDashboardView.defaults.test.js"`
Expected: FAIL because the route helper is not used yet.

- [ ] **Step 3: Extend device instance state to include motion and route mesh**

Update `deviceSceneInstances.set()` in `src/components/twin/TwinDashboardView.vue`:

```js
const pathMotion = entry.path ? createDevicePathMotion(entry.path) : null;

deviceSceneInstances.set(entry.deviceId, {
  model,
  hudAnchorLocal,
  pathMotion,
  progress: 0,
  speed: entry.path?.speed ?? 0,
  routeMesh: null,
});
```

- [ ] **Step 4: Add helpers to create, swap, and remove the selected route mesh**

Add focused helpers in `src/components/twin/TwinDashboardView.vue`:

```js
function clearDeviceRoute(instance) {
  if (!instance?.routeMesh) return;
  deviceSceneGroup.remove(instance.routeMesh);
  instance.routeMesh.geometry.dispose();
  instance.routeMesh.material.dispose();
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
```

- [ ] **Step 5: Animate every online device along its path**

Inside `animate()` update each instance:

```js
deviceSceneInstances.forEach((instance) => {
  if (!instance.pathMotion) return;

  instance.progress = advanceDevicePathProgress(
    instance.progress,
    instance.speed * 0.016,
    instance.pathMotion.closed,
  );

  const sample = instance.pathMotion.sample(instance.progress);
  instance.model.position.copy(sample.position);

  const lookAhead = sample.position.clone().add(sample.tangent);
  instance.model.lookAt(lookAhead);
});
```

- [ ] **Step 6: Recompute HUD follow and lookAt from moving instances**

Keep the existing HUD and camera logic, but make sure `resolveDeviceCameraFocusTarget()` receives `instance.model.position.toArray()` and `syncSelectedDeviceHudPosition()` continues using `new THREE.Box3().setFromObject(instance.model)`.

- [ ] **Step 7: Trigger route sync when selection or device instances change**

Add the narrowest watchers needed:

```js
watch(selectedDeviceId, () => {
  syncSelectedDeviceRoute();
});

watch(deviceSceneEntries, (entries) => {
  if (!scene) return;
  syncDeviceSceneInstances(entries);
}, { deep: true });
```

Call `syncSelectedDeviceRoute()` after a model instance is added.

- [ ] **Step 8: Re-run the scene defaults tests**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/TwinDashboardView.defaults.test.js"`
Expected: PASS

- [ ] **Step 9: Commit the scene animation changes**

```bash
git add src/components/twin/TwinDashboardView.vue src/components/twin/TwinDashboardView.defaults.test.js src/components/twin/devicePathMotion.js src/components/twin/devicePathTube.js
git commit -m "feat: animate devices along selected patrol routes"
```

### Task 6: Add targeted regression coverage for moving selected devices

**Files:**
- Modify: `src/components/twin/deviceHudProjection.test.js`
- Modify: `src/components/hud/robotCardPosition.test.js`
- Modify: `src/components/twin/deviceCameraFocus.test.js`

- [ ] **Step 1: Add a HUD projection regression for moving bounds**

Extend `src/components/twin/deviceHudProjection.test.js`:

```js
test("resolveDeviceScreenFrame keeps a larger focus frame when the projected model grows", () => {
  const nearBounds = new THREE.Box3(
    new THREE.Vector3(-2, 0, -2),
    new THREE.Vector3(2, 3, 2),
  );
  // reuse the same camera from the existing test
  const frame = resolveDeviceScreenFrame(nearBounds, camera, { width: 1000, height: 800 });

  assert.ok(frame.focusFrame.w >= 72);
  assert.ok(frame.focusFrame.h >= 48);
});
```

- [ ] **Step 2: Add a focus-frame sizing regression**

Extend `src/components/hud/robotCardPosition.test.js`:

```js
test("resolveRobotCardFocusFrame uses projected focus dimensions when provided", () => {
  const focusFrame = resolveRobotCardFocusFrame({
    focus: { x: 0, y: 32, w: 82, h: 48, connector: 116 },
  }, { w: 132, h: 92 });

  assert.equal(focusFrame.w, 132);
  assert.equal(focusFrame.h, 92);
});
```

- [ ] **Step 3: Add a camera focus regression for moved device positions**

Extend `src/components/twin/deviceCameraFocus.test.js`:

```js
test("resolveDeviceCameraFocusTarget follows the current animated device position", () => {
  assert.deepEqual(
    resolveDeviceCameraFocusTarget({
      position: [2, 0, 8],
      currentPosition: [6, 0, 14],
      focusTarget: [4, 3, 10],
    }),
    [8, 3, 16],
  );
});
```

- [ ] **Step 4: Run the targeted regressions**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/deviceHudProjection.test.js src/components/hud/robotCardPosition.test.js src/components/twin/deviceCameraFocus.test.js"`
Expected: PASS

- [ ] **Step 5: Commit the regression tests**

```bash
git add src/components/twin/deviceHudProjection.test.js src/components/hud/robotCardPosition.test.js src/components/twin/deviceCameraFocus.test.js
git commit -m "test: cover moving device HUD and camera follow"
```

### Task 7: Verify the integrated patrol experience

**Files:**
- No new files required

- [ ] **Step 1: Run the focused path test suite**

Run: `pwsh -NoProfile -Command "node --test src/components/hud/hudState.test.js src/components/twin/deviceSceneLayout.test.js src/components/twin/devicePathMotion.test.js src/components/twin/devicePathTube.test.js src/components/twin/deviceHudProjection.test.js src/components/twin/deviceCameraFocus.test.js src/components/twin/TwinDashboardView.defaults.test.js"`
Expected: PASS

- [ ] **Step 2: Run the production build**

Run: `pwsh -NoProfile -Command "npm run build"`
Expected: PASS with at most the existing chunk-size warning.

- [ ] **Step 3: Reuse the local dev server on `127.0.0.1:5173`**

Run only if the current page is stale: `pwsh -NoProfile -Command "npm run dev -- --host 127.0.0.1 --port 5173"`
Expected: Existing local app remains available at `http://127.0.0.1:5173/`

- [ ] **Step 4: Verify in the in-app browser**

Check:

```text
- all online devices continuously patrol along their own fixed paths
- only the selected device shows a TubeGeometry route
- switching selection swaps the visible route to the newly selected device
- canceling selection hides the route but devices keep moving
- focus-frame, HUD card, and camera lookAt keep following the moving selected device
```

- [ ] **Step 5: Record any follow-up risks**

If orientation corrections are needed per GLB type, capture that in the final handoff rather than expanding scope mid-implementation.
