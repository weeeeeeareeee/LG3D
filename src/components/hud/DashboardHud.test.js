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
  assert.match(dashboardHudSource, /showDeviceHud:/);
});

test("DashboardHud gates both side panels behind the business dashboard prop", () => {
  assert.match(dashboardHudSource, /v-show="props\.showBusinessPanels"/);
  assert.doesNotMatch(dashboardHudSource, /toggle-chip/);
});

test("DashboardHud keeps center inset aligned with business panel visibility", () => {
  assert.match(dashboardHudSource, /left: props\.showBusinessPanels \? "min\(22vw, 410px\)" : "16px"/);
  assert.match(dashboardHudSource, /right: props\.showBusinessPanels \? "min\(22vw, 410px\)" : "16px"/);
});

test("DashboardHud lets empty side-panel space pass clicks through to the scene", () => {
  assert.match(dashboardHudSource, /\.dashboard-hud :deep\(\.hud-panel\)/);
  assert.match(dashboardHudSource, /\.dashboard-hud__left \{[\s\S]*pointer-events: none;/);
  assert.match(dashboardHudSource, /\.dashboard-hud__right \{[\s\S]*pointer-events: none;/);
});

test("DashboardHud can hide the selected device HUD independently", () => {
  assert.match(dashboardHudSource, /<RobotInfoCard v-if="props\.showDeviceHud" \/>/);
});
