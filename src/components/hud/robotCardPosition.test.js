import test from "node:test";
import assert from "node:assert/strict";

import {
  resolveRobotCardAnchor,
  resolveRobotCardFocusFrame,
  resolveRobotCardStyle,
} from "./robotCardPosition.js";

test("resolveRobotCardAnchor uses the focus frame center as the follow anchor", () => {
  assert.deepEqual(
    resolveRobotCardAnchor({
      x: 0,
      y: 32,
      w: 82,
      h: 48,
    }),
    {
      x: 41,
      y: 56,
    },
  );
});

test("resolveRobotCardFocusFrame expands around the original focus center when the model projection changes", () => {
  assert.deepEqual(
    resolveRobotCardFocusFrame({
      focus: {
        x: 0,
        y: 32,
        w: 82,
        h: 48,
        connector: 116,
      },
    }, {
      w: 118,
      h: 86,
    }),
    {
      x: -18,
      y: 13,
      w: 118,
      h: 86,
      connector: 116,
    },
  );
});

test("resolveRobotCardStyle offsets the HUD card by the focus frame center for screen follow", () => {
  assert.deepEqual(
    resolveRobotCardStyle({
      position: { top: 38, left: 49 },
      focus: {
        x: 0,
        y: 32,
        w: 82,
        h: 48,
      },
    }, { x: 420, y: 455 }),
    {
      top: "455px",
      left: "420px",
      position: "fixed",
      transform: "translate(-41px, -56px)",
    },
  );
});

test("resolveRobotCardStyle uses the projected focus frame size when the device model changes", () => {
  assert.deepEqual(
    resolveRobotCardStyle({
      position: { top: 38, left: 49 },
      focus: {
        x: 0,
        y: 32,
        w: 82,
        h: 48,
        connector: 116,
      },
    }, { x: 420, y: 455 }, {
      x: -18,
      y: 13,
      w: 118,
      h: 86,
      connector: 116,
    }),
    {
      top: "455px",
      left: "420px",
      position: "fixed",
      transform: "translate(-41px, -56px)",
    },
  );
});

test("resolveRobotCardFocusFrame uses projected focus dimensions when provided", () => {
  const focusFrame = resolveRobotCardFocusFrame({
    focus: {
      x: 0,
      y: 32,
      w: 82,
      h: 48,
      connector: 116,
    },
  }, {
    w: 132,
    h: 92,
  });

  assert.equal(focusFrame.w, 132);
  assert.equal(focusFrame.h, 92);
});
