import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const indexCssSource = readFileSync(
  new URL("./index.css", import.meta.url),
  "utf8",
);

test("global styles use hand cursors for clickable controls", () => {
  assert.match(indexCssSource, /button,[\s\S]*\.el-radio-button__inner,[\s\S]*cursor: pointer;/);
  assert.match(indexCssSource, /\.el-select \.el-input__wrapper/);
  assert.match(indexCssSource, /button:disabled,[\s\S]*cursor: not-allowed;/);
});
