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
  assert.match(sceneSelectorSource, /:options="SCENE_OPTIONS"/);
  assert.match(sceneSelectorSource, /separator="\//);
  assert.doesNotMatch(sceneSelectorSource, /<el-select/);
  assert.doesNotMatch(sceneSelectorSource, /<el-option/);
  assert.doesNotMatch(sceneSelectorSource, /dashboardData\.scenes/);
  assert.doesNotMatch(sceneSelectorSource, /生产车间/);
  assert.doesNotMatch(sceneSelectorSource, /3楼/);
});

test("SceneSelector emits scene-change from the selected cascader level", () => {
  assert.match(sceneSelectorSource, /const emit = defineEmits\(\["scene-change"\]\);/);
  assert.match(sceneSelectorSource, /return \[props\.sceneMode\];/);
  assert.match(
    sceneSelectorSource,
    /const nextScene = Array\.isArray\(value\) \? value\.at\(-1\) : value;/,
  );
  assert.match(sceneSelectorSource, /emit\("scene-change", nextScene\);/);
  assert.match(sceneSelectorSource, /sceneMode:/);
  assert.match(sceneSelectorSource, /disabled:/);
});
