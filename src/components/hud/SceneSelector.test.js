import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sceneSelectorSource = readFileSync(
  new URL("./SceneSelector.vue", import.meta.url),
  "utf8",
);

test("SceneSelector exposes only outside and prison room scene choices", () => {
  assert.match(sceneSelectorSource, /value: "outside", label: "外景"/);
  assert.match(sceneSelectorSource, /value: "inside", label: "监室"/);
  assert.match(sceneSelectorSource, /<el-cascader/);
  assert.match(sceneSelectorSource, /:model-value="selectedScene"/);
  assert.match(sceneSelectorSource, /:options="SCENE_OPTIONS"/);
  assert.match(sceneSelectorSource, /:props="CASCADER_PROPS"/);
  assert.match(sceneSelectorSource, /separator="\//);
  assert.match(sceneSelectorSource, /@change="handleSceneChange"/);
  assert.doesNotMatch(sceneSelectorSource, /<el-select/);
  assert.doesNotMatch(sceneSelectorSource, /<el-option/);
  assert.doesNotMatch(sceneSelectorSource, /dashboardData\.scenes/);
  assert.doesNotMatch(sceneSelectorSource, /生产车间/);
  assert.doesNotMatch(sceneSelectorSource, /3楼/);
});

test("SceneSelector emits scene-change from the selected cascader level", () => {
  assert.match(sceneSelectorSource, /const emit = defineEmits\(\["scene-change"\]\);/);
  assert.match(sceneSelectorSource, /emitPath: false/);
  assert.match(sceneSelectorSource, /const selectedScene = computed\(\(\) => props\.sceneMode\);/);
  assert.match(
    sceneSelectorSource,
    /const nextScene = Array\.isArray\(value\) \? value\.at\(-1\) : value;/,
  );
  assert.match(sceneSelectorSource, /if \(nextScene && nextScene !== props\.sceneMode\)/);
  assert.match(sceneSelectorSource, /emit\("scene-change", nextScene\);/);
  assert.match(sceneSelectorSource, /sceneMode:/);
  assert.match(sceneSelectorSource, /disabled:/);
});

test("SceneSelector restores pointer events for the HUD cascader popper", () => {
  assert.match(sceneSelectorSource, /\.scene-selector \{[\s\S]*pointer-events: auto;/);
  assert.match(sceneSelectorSource, /\.scene-selector__select \{[\s\S]*pointer-events: auto;/);
  assert.match(sceneSelectorSource, /:global\(\.scene-selector__popper\.el-popper\) \{[\s\S]*pointer-events: auto;/);
  assert.match(sceneSelectorSource, /:global\(\.scene-selector__popper\.el-popper \*\) \{[\s\S]*pointer-events: auto;/);
});
