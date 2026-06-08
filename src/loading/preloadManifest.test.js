import test from "node:test";
import assert from "node:assert/strict";
import {
  ENVIRONMENT_ASSET_URLS,
  GLB_ASSET_URLS,
  LOGIN_IMAGE_URLS,
  PRELOAD_ASSET_URLS,
} from "./preloadManifest.js";

test("PRELOAD_ASSET_URLS starts with login images", () => {
  assert.deepEqual(
    PRELOAD_ASSET_URLS.slice(0, LOGIN_IMAGE_URLS.length),
    LOGIN_IMAGE_URLS,
  );
});

test("PRELOAD_ASSET_URLS includes the public glb models used by the project", () => {
  assert.ok(GLB_ASSET_URLS.includes("/glb/outside/dimian.glb"));
  assert.ok(GLB_ASSET_URLS.includes("/glb/outside/building-h.glb"));
  assert.ok(GLB_ASSET_URLS.includes("/glb/device/dogbot.glb"));
  assert.ok(GLB_ASSET_URLS.includes("/building.glb"));
  assert.ok(GLB_ASSET_URLS.includes("/door.glb"));
});

test("PRELOAD_ASSET_URLS includes environment exr and hdr assets", () => {
  assert.ok(ENVIRONMENT_ASSET_URLS.includes("/daytime.exr"));
  assert.ok(ENVIRONMENT_ASSET_URLS.includes("/glb/outside/yun.hdr"));
  assert.ok(PRELOAD_ASSET_URLS.includes("/daytime.exr"));
  assert.ok(PRELOAD_ASSET_URLS.includes("/glb/outside/yun.hdr"));
});

test("PRELOAD_ASSET_URLS does not contain duplicates", () => {
  assert.equal(
    new Set(PRELOAD_ASSET_URLS).size,
    PRELOAD_ASSET_URLS.length,
  );
});
