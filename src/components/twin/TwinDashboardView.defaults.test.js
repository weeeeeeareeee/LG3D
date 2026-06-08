import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const twinDashboardViewSource = readFileSync(
  new URL("./TwinDashboardView.vue", import.meta.url),
  "utf8",
);

test("TwinDashboardView uses the requested hover glow default values", () => {
  assert.match(twinDashboardViewSource, /const hoverShellOffsetRatio = ref\(0\.02\);/);
  assert.match(twinDashboardViewSource, /const hoverShellOpacity = ref\(0\.1\);/);
  assert.match(twinDashboardViewSource, /const hoverShellFeather = ref\(0\.6\);/);
  assert.match(twinDashboardViewSource, /const hoverShellGlowIntensity = ref\(0\.8\);/);
  assert.match(twinDashboardViewSource, /const hoverBloomStrength = ref\(0\.2\);/);
  assert.match(twinDashboardViewSource, /const hoverBloomRadius = ref\(0\.2\);/);
  assert.match(twinDashboardViewSource, /const hoverBloomThreshold = ref\(0\.2\);/);
});
