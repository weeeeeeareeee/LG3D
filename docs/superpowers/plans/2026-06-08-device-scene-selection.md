# Device Scene Selection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the online device list drive 3D device instancing and selected-device highlighting in the twin dashboard.

**Architecture:** Add a shared HUD state layer for online-device filtering and selection, add a pure layout helper for device scene instances, then wire the HUD and Three.js view to those shared contracts. Keep rendering logic thin by pushing selection fallback and position mapping into testable JavaScript modules.

**Tech Stack:** Vue 3, Three.js, Node test runner, Vite

---

### Task 1: Document the approved design

**Files:**
- Create: `docs/superpowers/specs/2026-06-08-device-scene-selection-design.md`
- Create: `docs/superpowers/plans/2026-06-08-device-scene-selection.md`

- [ ] **Step 1: Save the design spec**

Write the approved behavior, state model, scene mapping, and testing strategy into the spec file.

- [ ] **Step 2: Save the implementation plan**

Write the task-by-task execution plan into the plan file.

### Task 2: Add failing tests for HUD selection state

**Files:**
- Create: `src/components/hud/hudState.test.js`
- Modify: `src/components/hud/hudState.js`

- [ ] **Step 1: Write the failing tests**

Add tests that expect:

```js
getOnlineDevices(sampleDevices)
resolveSelectedDeviceId(sampleDevices, currentId)
createHudDeviceState(sampleDevices)
```

to expose online-only filtering, default selection, and fallback selection.

- [ ] **Step 2: Run the state tests to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/hud/hudState.test.js"`

Expected: FAIL because the new helpers are not exported yet.

- [ ] **Step 3: Implement the minimal shared state**

Add pure helpers plus a small state factory that exports:

```js
devices
onlineDevices
selectedDeviceId
selectedDevice
selectDevice()
pauseDevice()
```

- [ ] **Step 4: Re-run the state tests**

Run: `pwsh -NoProfile -Command "node --test src/components/hud/hudState.test.js"`

Expected: PASS

### Task 3: Add failing tests for scene instance layout

**Files:**
- Create: `src/components/twin/deviceSceneLayout.js`
- Create: `src/components/twin/deviceSceneLayout.test.js`

- [ ] **Step 1: Write the failing tests**

Add tests that expect `buildDeviceSceneEntries()` to:

```js
- ignore paused devices
- reuse the base GLB for matching types
- spread same-type devices across distinct positions
- keep UAV entries above ground-device baselines
```

- [ ] **Step 2: Run the layout tests to verify failure**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/deviceSceneLayout.test.js"`

Expected: FAIL because the layout helper does not exist yet.

- [ ] **Step 3: Implement the minimal layout helper**

Create a pure mapping function from online devices to scene instance definitions using `DEVICE_MODEL_DEFS`.

- [ ] **Step 4: Re-run the layout tests**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/deviceSceneLayout.test.js"`

Expected: PASS

### Task 4: Wire the HUD to shared online/selected state

**Files:**
- Modify: `src/components/hud/DeviceList.vue`
- Modify: `src/components/hud/RobotInfoCard.vue`
- Modify: `src/components/hud/hudState.js`

- [ ] **Step 1: Update `DeviceList.vue` to use shared selection**

Render from `onlineDevices`, add item click selection, selected styling, and keep the pause action.

- [ ] **Step 2: Update `RobotInfoCard.vue` to show only the selected online device**

Switch from a `v-for` over all running markers to a single selected marker card.

- [ ] **Step 3: Run targeted tests**

Run: `pwsh -NoProfile -Command "node --test src/components/hud/hudState.test.js"`

Expected: PASS

### Task 5: Wire the Three.js scene to online device instances

**Files:**
- Modify: `src/components/twin/TwinDashboardView.vue`
- Modify: `src/components/twin/deviceSceneConfig.test.js`
- Modify: `src/components/twin/TwinDashboardView.defaults.test.js`
- Modify or create supporting helpers as needed under `src/components/twin/`

- [ ] **Step 1: Replace fixed device loading with instance sync**

Use `onlineDevices` plus `buildDeviceSceneEntries()` to create scene instances per online device.

- [ ] **Step 2: Add selected-instance highlighting**

Track `device.id -> model/helper` mappings and toggle the helper visibility from `selectedDeviceId`.

- [ ] **Step 3: Keep the sync reactive**

Watch online devices and selected device changes so the scene updates after pause/select actions.

- [ ] **Step 4: Run the scene-related tests**

Run: `pwsh -NoProfile -Command "node --test src/components/twin/deviceSceneLayout.test.js src/components/twin/deviceSceneConfig.test.js src/components/twin/TwinDashboardView.defaults.test.js"`

Expected: PASS

### Task 6: Verify the integrated experience

**Files:**
- No new files required

- [ ] **Step 1: Run the full test suite**

Run: `pwsh -NoProfile -Command "node --test"`

Expected: PASS

- [ ] **Step 2: Start or reuse the local dev server**

Run: `pwsh -NoProfile -Command "npm run dev -- --host 127.0.0.1 --port 5173"`

Expected: Vite serves `http://127.0.0.1:5173/`

- [ ] **Step 3: Verify in the in-app browser**

Check that:

```text
- only run devices appear in the list
- clicking a listed device changes the selected card
- clicking a listed device highlights exactly one 3D instance
- pausing the selected device removes it and moves selection to another online device
```

- [ ] **Step 4: Record any follow-up risks**

Capture any residual UI issues or missing reverse-selection behavior in the final handoff.
