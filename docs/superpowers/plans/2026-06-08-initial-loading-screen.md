# Initial Loading Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a first-load loading screen that appears immediately on site open, preloads the login screen's key static assets, stays visible for at least 3 seconds, and fades out into the existing login screen.

**Architecture:** Render a shell loading overlay directly in `index.html` so the browser can show it before Vue mounts. Move the loading state machine into a focused `src/loading` module that preloads key assets, drives Canvas animations, and decides when the overlay may exit. Keep Vue application logic unchanged except for letting `main.js` bootstrap and tear down the loader around app mount.

**Tech Stack:** Vite, Vue 3, native DOM APIs, Canvas 2D, Node test runner

---

## File Structure

- Modify: `index.html`
  - Add the initial loading overlay DOM and critical inline styles.
- Modify: `src/main.js`
  - Bootstrap the initial loader before mounting Vue and await its completion after mount.
- Create: `src/loading/createInitialLoader.js`
  - Encapsulate resource preloading, timing gates, canvas drawing, fade-out, and cleanup.
- Create: `src/loading/loaderState.js`
  - Hold pure logic for completion thresholds, progress calculation, and finish gating.
- Create: `src/loading/loaderState.test.js`
  - Cover minimum-duration and completion logic with fast deterministic tests.
- Modify: `src/index.css`
  - Add a small root visibility rule so the app does not flash beneath the loader before takeover.

### Task 1: Add loader state logic with tests

**Files:**
- Create: `src/loading/loaderState.js`
- Create: `src/loading/loaderState.test.js`

- [ ] **Step 1: Write the failing tests**

```js
import test from "node:test";
import assert from "node:assert/strict";
import {
  clampProgress,
  createLoaderGate,
  getAssetProgress,
} from "./loaderState.js";

test("getAssetProgress counts failed assets as completed", () => {
  assert.equal(
    getAssetProgress({ total: 6, loaded: 4, failed: 2 }),
    100,
  );
});

test("clampProgress keeps values inside 0-100", () => {
  assert.equal(clampProgress(-10), 0);
  assert.equal(clampProgress(38.4), 38.4);
  assert.equal(clampProgress(140), 100);
});

test("createLoaderGate waits for both assets and minimum duration", () => {
  const gate = createLoaderGate({ minDurationMs: 3000, timeoutMs: 12000 });

  gate.markAssetsDone();
  assert.equal(gate.canFinishAt(2500), false);
  assert.equal(gate.canFinishAt(3000), true);
});

test("createLoaderGate allows timeout exit even when assets are unfinished", () => {
  const gate = createLoaderGate({ minDurationMs: 3000, timeoutMs: 12000 });
  assert.equal(gate.canFinishAt(11999), false);
  assert.equal(gate.canFinishAt(12000), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/loading/loaderState.test.js`
Expected: `FAIL` because `src/loading/loaderState.js` does not exist yet.

- [ ] **Step 3: Write the minimal implementation**

```js
export function clampProgress(value) {
  return Math.min(100, Math.max(0, value));
}

export function getAssetProgress({ total, loaded, failed }) {
  if (!total) {
    return 100;
  }

  return clampProgress(((loaded + failed) / total) * 100);
}

export function createLoaderGate({ minDurationMs, timeoutMs }) {
  let assetsDone = false;

  return {
    markAssetsDone() {
      assetsDone = true;
    },
    canFinishAt(elapsedMs) {
      if (elapsedMs >= timeoutMs) {
        return true;
      }

      return assetsDone && elapsedMs >= minDurationMs;
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test src/loading/loaderState.test.js`
Expected: `PASS` with 4 passing tests.

- [ ] **Step 5: Commit**

```bash
git add src/loading/loaderState.js src/loading/loaderState.test.js
git commit -m "test: add loader state coverage"
```

### Task 2: Build the loading overlay module

**Files:**
- Create: `src/loading/createInitialLoader.js`
- Modify: `index.html`

- [ ] **Step 1: Write the failing test for any new pure helper**

If a new pure helper is needed for the overlay module, add its test in `src/loading/loaderState.test.js` first and verify it fails before implementation. If no new pure helper is needed, skip to Step 2 without adding extra abstraction.

- [ ] **Step 2: Implement the overlay DOM contract in `index.html`**

Add:

```html
<div id="initial-loader" class="initial-loader" aria-live="polite">
  <div class="initial-loader__orb">
    <canvas id="initial-loader-orb" width="300" height="300"></canvas>
  </div>
  <div class="initial-loader__label">LOADING</div>
  <div class="initial-loader__bar">
    <canvas id="initial-loader-progress" width="400" height="6"></canvas>
  </div>
  <div id="initial-loader-percent" class="initial-loader__percent">0%</div>
</div>
```

and inline critical styles for:

- fullscreen fixed positioning
- dark background
- centered layout
- fade-out transition via `.is-leaving`
- responsive canvas sizing

- [ ] **Step 3: Implement the loader module**

`src/loading/createInitialLoader.js` should:

- collect loader DOM nodes
- start particle orb animation with `requestAnimationFrame`
- preload:
  - `/login/background.png`
  - `/login/background-light.png`
  - `/login/topFrame 3.png`
  - `/login/login-left.png`
  - `/login/logo.png`
  - `/login/show.png`
- update percent text and progress bar canvas on every asset completion
- use `createLoaderGate({ minDurationMs: 3000, timeoutMs: 12000 })`
- expose:

```js
export function createInitialLoader() {
  return {
    mount() {},
    attachAppRoot() {},
    async waitForExit() {},
    destroy() {},
  };
}
```

- [ ] **Step 4: Run focused verification**

Run: `node --test src/loading/loaderState.test.js`
Expected: still `PASS`

- [ ] **Step 5: Commit**

```bash
git add index.html src/loading/createInitialLoader.js src/loading/loaderState.js src/loading/loaderState.test.js
git commit -m "feat: add initial loading overlay"
```

### Task 3: Integrate the loader with app bootstrap

**Files:**
- Modify: `src/main.js`
- Modify: `src/index.css`

- [ ] **Step 1: Write the failing test if bootstrap logic requires a new pure helper**

If app bootstrap needs a new pure helper to coordinate visibility or completion state, add it to `src/loading/loaderState.test.js` first and verify failure. If not, continue without introducing test-only indirection.

- [ ] **Step 2: Implement minimal bootstrap integration**

Update `src/main.js` to:

```js
import { createApp } from "vue";
import ElementPlus from "element-plus";
import "element-plus/dist/index.css";
import "./index.css";
import App from "./App.vue";
import { createInitialLoader } from "./loading/createInitialLoader.js";

const loader = createInitialLoader();
loader.mount();

const app = createApp(App);
app.use(ElementPlus);
app.mount("#root");

loader.attachAppRoot();
await loader.waitForExit();
loader.destroy();
```

Update `src/index.css` so:

- `#root` starts fully visible to layout but can be visually covered by the loader
- no global style fights the overlay
- body background remains consistent with the loader background

- [ ] **Step 3: Run targeted tests**

Run: `node --test src/loading/loaderState.test.js src/components/login/loginState.test.js`
Expected: `PASS`

- [ ] **Step 4: Run build verification**

Run: `npm run build`
Expected: Vite build completes successfully with exit code 0.

- [ ] **Step 5: Commit**

```bash
git add src/main.js src/index.css
git commit -m "feat: bootstrap initial loading screen"
```

## Self-Review

- Spec coverage:
  - immediate first-paint loading: covered by `index.html` task
  - 3-second minimum: covered by `loaderState.js`
  - login asset preloading: covered by `createInitialLoader.js`
  - fade-out and cleanup: covered by overlay module and bootstrap integration
  - failure/timeout fallback: covered by gate logic and overlay module
- Placeholder scan:
  - no `TODO`, `TBD`, or "appropriate handling" placeholders remain
- Type consistency:
  - `createInitialLoader`, `createLoaderGate`, `waitForExit`, and test names are consistent across tasks
