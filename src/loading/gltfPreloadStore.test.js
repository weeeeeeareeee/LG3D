import test from "node:test";
import assert from "node:assert/strict";
import { createGltfPreloadStore } from "./gltfPreloadStore.js";

test("createGltfPreloadStore reuses the same in-flight promise per url", async () => {
  const calls = [];
  const store = createGltfPreloadStore({
    load(url) {
      calls.push(url);
      return Promise.resolve({ scene: { url } });
    },
    clone(scene) {
      return { ...scene };
    },
  });

  const first = store.preload("/foo.glb");
  const second = store.preload("/foo.glb");

  assert.equal(first, second);
  await first;
  assert.deepEqual(calls, ["/foo.glb"]);
});

test("createGltfPreloadStore instantiate returns cloned scenes from cached gltf", async () => {
  const store = createGltfPreloadStore({
    load(url) {
      return Promise.resolve({ scene: { url, token: 1 } });
    },
    clone(scene) {
      return { ...scene, cloned: true };
    },
  });

  const first = await store.instantiate("/bar.glb");
  const second = await store.instantiate("/bar.glb");

  assert.notEqual(first, second);
  assert.deepEqual(first, { url: "/bar.glb", token: 1, cloned: true });
  assert.deepEqual(second, { url: "/bar.glb", token: 1, cloned: true });
});

test("createGltfPreloadStore instantiateWithAnimations returns cloned scene and clips", async () => {
  const clips = [{ name: "walk" }];
  const store = createGltfPreloadStore({
    load(url) {
      return Promise.resolve({ scene: { url, token: 2 }, animations: clips });
    },
    clone(scene) {
      return { ...scene, cloned: true };
    },
  });

  const instance = await store.instantiateWithAnimations("/walk.glb");

  assert.deepEqual(instance.scene, { url: "/walk.glb", token: 2, cloned: true });
  assert.equal(instance.animations, clips);
});
