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
