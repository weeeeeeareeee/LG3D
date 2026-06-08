import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dashboardHudSource = readFileSync(
  new URL("./DashboardHud.vue", import.meta.url),
  "utf8",
);

test("DashboardHud exposes toggle state for both side panels", () => {
  assert.match(dashboardHudSource, /const props = defineProps\(\{/);
  assert.match(dashboardHudSource, /showBusinessPanels:/);
});

test("DashboardHud gates both side panels behind the business dashboard prop", () => {
  assert.match(dashboardHudSource, /v-show="props\.showBusinessPanels"/);
  assert.doesNotMatch(dashboardHudSource, /toggle-chip/);
});

test("DashboardHud keeps center inset aligned with business panel visibility", () => {
  assert.match(dashboardHudSource, /left: props\.showBusinessPanels \? "min\(22vw, 410px\)" : "16px"/);
  assert.match(dashboardHudSource, /right: props\.showBusinessPanels \? "min\(22vw, 410px\)" : "16px"/);
});
