import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const robotInfoCardSource = readFileSync(
  new URL("./RobotInfoCard.vue", import.meta.url),
  "utf8",
);

test("RobotInfoCard lets scene device clicks pass through the card chrome", () => {
  assert.match(robotInfoCardSource, /\.robot-card \{[\s\S]*pointer-events: none;/);
  assert.match(robotInfoCardSource, /\.robot-card__pause \{[\s\S]*pointer-events: auto;/);
});

test("RobotInfoCard pauses only the selected device action", () => {
  assert.match(robotInfoCardSource, /pauseDeviceAction\(marker\.id\)/);
});

test("RobotInfoCard renders progress from the selected device marker", () => {
  assert.match(robotInfoCardSource, /:style="\{ width: `\$\{marker\.progress\}%` \}"/);
});

test("RobotInfoCard marks the network icon as connected green", () => {
  assert.match(robotInfoCardSource, /class="robot-card__action-icon"/);
  assert.match(robotInfoCardSource, /:class="\{ network: action\.src === hudIcons\.actionSignal \}"/);
  assert.match(robotInfoCardSource, /\.robot-card__action-icon\.network :deep\(\.hud-icon\)/);
  assert.match(robotInfoCardSource, /rgb\(48 212 84 \/ 58%\)/);
});

test("RobotInfoCard switches the pause button icon when the action is paused", () => {
  assert.match(robotInfoCardSource, /marker\.actionPaused \? hudIcons\.actionPlay : hudIcons\.actionPause/);
  assert.match(robotInfoCardSource, /marker\.actionPaused \? '恢复任务' : '暂停任务'/);
  assert.match(robotInfoCardSource, /\.robot-card__pause\.is-paused/);
});
