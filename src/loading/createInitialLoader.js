import {
  clampProgress,
  createLoaderGate,
  getAssetProgress,
} from "./loaderState.js";
import { environmentPreloadStore } from "./environmentPreloadStore.js";
import { gltfPreloadStore } from "./gltfPreloadStore.js";
import { PRELOAD_ASSET_URLS } from "./preloadManifest.js";

const MIN_DURATION_MS = 3000;
const TIMEOUT_MS = Number.POSITIVE_INFINITY;
const LEAVE_DURATION_MS = 720;

export function createInitialLoader() {
  const loaderElement = document.getElementById("initial-loader");
  const orbCanvas = document.getElementById("initial-loader-orb");
  const progressCanvas = document.getElementById("initial-loader-progress");
  const percentElement = document.getElementById("initial-loader-percent");

  if (!loaderElement || !progressCanvas || !percentElement) {
    return {
      mount() {},
      waitForReady() {
        return Promise.resolve();
      },
      leave() {
        return Promise.resolve();
      },
      destroy() {},
    };
  }

  const gate = createLoaderGate({
    minDurationMs: MIN_DURATION_MS,
    timeoutMs: TIMEOUT_MS,
  });

  const orbContext = orbCanvas?.getContext("2d") ?? null;
  const progressContext = progressCanvas.getContext("2d");
  const particles = orbContext ? createParticles(200) : [];

  let animationFrame = 0;
  let startTime = 0;
  let lastRenderedProgress = -1;
  let loadedAssets = 0;
  let failedAssets = 0;
  let mounted = false;
  let ready = false;
  let leaving = false;
  let readyResolved = false;
  let leaveResolved = false;

  const readyPromise = new Promise((resolve) => {
    function resolveOnce() {
      if (readyResolved) {
        return;
      }

      readyResolved = true;
      ready = true;
      resolve();
    }

    maybeResolveReady.resolve = resolveOnce;
  });

  const leavePromise = new Promise((resolve) => {
    function resolveOnce() {
      if (leaveResolved) {
        return;
      }

      leaveResolved = true;
      resolve();
    }

    leaveOverlay.resolve = resolveOnce;
  });

  function mount() {
    if (mounted) {
      return;
    }

    mounted = true;
    startTime = performance.now();
    document.body.classList.add("initial-loader-pending");
    renderProgress(0);
    startAssetPreload();
    runFrame();
  }

  function waitForReady() {
    return readyPromise;
  }

  async function leave() {
    await readyPromise;

    if (leaving) {
      return leavePromise;
    }

    leaving = true;
    renderProgress(100);
    cancelAnimationFrame(animationFrame);
    document.body.classList.remove("initial-loader-pending");
    document.body.classList.add("initial-loader-app-ready");
    loaderElement.classList.add("is-leaving");

    const finish = () => {
      loaderElement.classList.add("is-hidden");
      leaveOverlay.resolve?.();
    };

    loaderElement.addEventListener("transitionend", finish, { once: true });
    window.setTimeout(finish, LEAVE_DURATION_MS + 120);

    return leavePromise;
  }

  function destroy() {
    cancelAnimationFrame(animationFrame);
    document.body.classList.remove(
      "initial-loader-pending",
      "initial-loader-app-ready",
    );
    loaderElement.remove();
    maybeResolveReady.resolve?.();
    leaveOverlay.resolve?.();
  }

  function startAssetPreload() {
    if (!PRELOAD_ASSET_URLS.length) {
      gate.markAssetsDone();
      maybeResolveReady();
      return;
    }

    PRELOAD_ASSET_URLS.forEach((assetUrl) => {
      preloadAsset(assetUrl).then(
        () => {
          loadedAssets += 1;
          handleAssetUpdate();
        },
        () => {
          failedAssets += 1;
          handleAssetUpdate();
        },
      );
    });
  }

  function handleAssetUpdate() {
    if (loadedAssets + failedAssets >= PRELOAD_ASSET_URLS.length) {
      gate.markAssetsDone();
    }

    renderProgress(getDisplayProgress(getElapsed()));
    maybeResolveReady();
  }

  function runFrame() {
    const elapsed = getElapsed();

    if (orbContext && orbCanvas) {
      drawParticleOrb(orbContext, orbCanvas, particles, elapsed);
    }

    renderProgress(getDisplayProgress(elapsed));
    maybeResolveReady(elapsed);

    if (!leaving) {
      animationFrame = requestAnimationFrame(runFrame);
    }
  }

  function renderProgress(value) {
    const roundedProgress = Math.round(clampProgress(value));
    if (roundedProgress === lastRenderedProgress) {
      return;
    }

    lastRenderedProgress = roundedProgress;
    drawProgressBar(progressContext, progressCanvas, roundedProgress);
    percentElement.textContent = `${roundedProgress}%`;
  }

  function getDisplayProgress(elapsedMs) {
    const assetProgress = getAssetProgress({
      total: PRELOAD_ASSET_URLS.length,
      loaded: loadedAssets,
      failed: failedAssets,
    });
    const timeProgress = clampProgress((elapsedMs / MIN_DURATION_MS) * 100);

    if (gate.canFinishAt(elapsedMs)) {
      return 100;
    }

    return Math.min(assetProgress, timeProgress);
  }

  function maybeResolveReady(elapsedOverride) {
    if (ready) {
      return;
    }

    const elapsed = elapsedOverride ?? getElapsed();
    if (!gate.canFinishAt(elapsed)) {
      return;
    }

    renderProgress(100);
    maybeResolveReady.resolve?.();
  }

  function getElapsed() {
    return performance.now() - startTime;
  }

  return {
    mount,
    waitForReady,
    leave,
    destroy,
  };
}

function leaveOverlay() {}

function preloadAsset(src) {
  if (src.endsWith(".glb")) {
    return gltfPreloadStore.preload(src).then(() => undefined);
  }

  if (src.endsWith(".exr") || src.endsWith(".hdr")) {
    return environmentPreloadStore.preload(src).then(() => undefined);
  }

  return preloadImage(src);
}

function preloadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Failed to load ${src}`));
    image.src = src;
  });
}

function createParticles(count) {
  const particles = [];

  for (let index = 0; index < count; index += 1) {
    const phi = Math.acos(-1 + (2 * index) / count);
    const theta = Math.sqrt(count * Math.PI) * phi;

    particles.push({
      x: Math.sin(phi) * Math.cos(theta),
      y: Math.sin(phi) * Math.sin(theta),
      z: Math.cos(phi),
      size: 1 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return particles;
}

function drawParticleOrb(context, canvas, particles, elapsedMs) {
  const width = canvas.width;
  const height = canvas.height;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.35;
  const time = elapsedMs * 0.0012;

  context.clearRect(0, 0, width, height);

  particles.forEach((particle) => {
    let x = particle.x;
    let y = particle.y;
    let z = particle.z;

    const cosY = Math.cos(time * 0.9);
    const sinY = Math.sin(time * 0.9);
    const rotatedX = x * cosY - z * sinY;
    const rotatedZ = x * sinY + z * cosY;
    x = rotatedX;
    z = rotatedZ;

    const cosX = Math.cos(time * 0.55);
    const sinX = Math.sin(time * 0.55);
    const rotatedY = y * cosX - z * sinX;
    const depthZ = y * sinX + z * cosX;
    y = rotatedY;
    z = depthZ;

    const depth = z * 0.5 + 0.5;
    const glow = Math.sin(time * 3 + particle.phase) * 0.3 + 0.7;
    const alpha = (0.24 + depth * 0.76) * glow;
    const size = particle.size * (1 + depth * 0.55);
    const red = Math.floor(67 + (147 - 67) * depth);
    const green = Math.floor(164 + (74 - 164) * depth);
    const blue = Math.floor(254 + (255 - 254) * depth);

    context.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
    context.beginPath();
    context.arc(centerX + radius * x, centerY + radius * y, size, 0, Math.PI * 2);
    context.fill();
  });
}

function drawProgressBar(context, canvas, progress) {
  if (!context) {
    return;
  }

  const width = canvas.width;
  const height = canvas.height;
  const radius = height / 2;
  const safeProgress = clampProgress(progress);
  const dotPosition = Math.max(radius, (safeProgress / 100) * width);

  context.clearRect(0, 0, width, height);

  context.fillStyle = "#1a1a2e";
  drawRoundedRect(context, 0, 0, width, height, radius);
  context.fill();

  if (safeProgress <= 0) {
    return;
  }

  const fillWidth = Math.max(radius, dotPosition - 2);
  const tailGradient = context.createLinearGradient(0, 0, fillWidth, 0);
  tailGradient.addColorStop(0, "rgba(67, 164, 254, 0)");
  tailGradient.addColorStop(0.52, "rgba(100, 130, 255, 0.52)");
  tailGradient.addColorStop(1, "rgba(67, 164, 254, 1)");

  context.fillStyle = tailGradient;
  drawRoundedRect(context, 0, 0, fillWidth, height, radius);
  context.fill();

  const outerGlow = context.createRadialGradient(
    dotPosition,
    height / 2,
    0,
    dotPosition,
    height / 2,
    20,
  );
  outerGlow.addColorStop(0, "rgba(150, 200, 255, 0.8)");
  outerGlow.addColorStop(0.3, "rgba(100, 150, 255, 0.4)");
  outerGlow.addColorStop(1, "rgba(67, 164, 254, 0)");

  context.fillStyle = outerGlow;
  context.beginPath();
  context.arc(dotPosition, height / 2, 20, 0, Math.PI * 2);
  context.fill();

  const innerGlow = context.createRadialGradient(
    dotPosition,
    height / 2,
    0,
    dotPosition,
    height / 2,
    8,
  );
  innerGlow.addColorStop(0, "rgba(220, 240, 255, 0.92)");
  innerGlow.addColorStop(0.55, "rgba(150, 200, 255, 0.62)");
  innerGlow.addColorStop(1, "rgba(100, 180, 255, 0.2)");

  context.fillStyle = innerGlow;
  context.beginPath();
  context.arc(dotPosition, height / 2, 8, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#ffffff";
  context.beginPath();
  context.arc(dotPosition, height / 2, 3, 0, Math.PI * 2);
  context.fill();
}

function drawRoundedRect(context, x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2);

  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.lineTo(x + width - safeRadius, y);
  context.arcTo(x + width, y, x + width, y + safeRadius, safeRadius);
  context.lineTo(x + width, y + height - safeRadius);
  context.arcTo(x + width, y + height, x + width - safeRadius, y + height, safeRadius);
  context.lineTo(x + safeRadius, y + height);
  context.arcTo(x, y + height, x, y + height - safeRadius, safeRadius);
  context.lineTo(x, y + safeRadius);
  context.arcTo(x, y, x + safeRadius, y, safeRadius);
  context.closePath();
}
