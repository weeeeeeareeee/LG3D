import test from "node:test";
import assert from "node:assert/strict";

import { hudIcons } from "./hudIcons.js";

test("hudIcons uses the green online wifi icon for visible devices", () => {
  assert.equal(hudIcons.actionSignal, "/lanhu/action-wifi.png");
});
