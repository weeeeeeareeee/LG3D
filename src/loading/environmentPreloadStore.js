import { EXRLoader } from "three/addons/loaders/EXRLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";

export function createEnvironmentPreloadStore({ load }) {
  const entries = new Map();

  function preload(url) {
    if (!entries.has(url)) {
      entries.set(url, Promise.resolve().then(() => load(url)));
    }

    return entries.get(url);
  }

  return {
    preload,
  };
}

const exrLoader = new EXRLoader();
const hdrLoader = new HDRLoader();

export const environmentPreloadStore = createEnvironmentPreloadStore({
  load(url) {
    if (url.endsWith(".hdr")) {
      return hdrLoader.loadAsync(url);
    }

    return exrLoader.loadAsync(url);
  },
});
