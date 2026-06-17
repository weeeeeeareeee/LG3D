import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";

export function createGltfPreloadStore({
  load,
  clone: cloneScene,
}) {
  const entries = new Map();

  function preload(url) {
    if (!entries.has(url)) {
      entries.set(url, Promise.resolve().then(() => load(url)));
    }

    return entries.get(url);
  }

  async function instantiate(url) {
    const gltf = await preload(url);
    return cloneScene(gltf.scene);
  }

  async function instantiateWithAnimations(url) {
    const gltf = await preload(url);
    return {
      scene: cloneScene(gltf.scene),
      animations: gltf.animations ?? [],
    };
  }

  return {
    preload,
    instantiate,
    instantiateWithAnimations,
  };
}

const loader = new GLTFLoader();

export const gltfPreloadStore = createGltfPreloadStore({
  load(url) {
    return loader.loadAsync(url);
  },
  clone(scene) {
    return clone(scene);
  },
});
