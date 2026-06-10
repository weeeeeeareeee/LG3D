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
