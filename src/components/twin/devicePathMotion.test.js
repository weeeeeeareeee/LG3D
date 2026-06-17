import test from "node:test";
import assert from "node:assert/strict";

import {
  advanceDevicePathProgress,
  createDevicePathMotion,
} from "./devicePathMotion.js";

test("createDevicePathMotion builds a CatmullRomCurve3 from path points", () => {
  const motion = createDevicePathMotion({
    points: [
      [0, 0, 0],
      [4, 0, 2],
      [8, 0, 0],
    ],
    closed: true,
    speed: 0.035,
  });

  assert.equal(typeof motion.curve.getPointAt, "function");
  assert.equal(motion.closed, true);
  assert.equal(motion.speed, 0.035);
  assert.ok(motion.length > 0);
});

test("advanceDevicePathProgress wraps closed-path progress into 0..1", () => {
  assert.equal(
    Number(advanceDevicePathProgress(0.98, 0.05, true).toFixed(6)),
    0.03,
  );
});

test("advanceDevicePathProgress clamps open-path progress into 0..1", () => {
  assert.equal(advanceDevicePathProgress(0.98, 0.05, false), 1);
  assert.equal(advanceDevicePathProgress(0.02, -0.05, false), 0);
});

test("createDevicePathMotion samples a new position and forward tangent from progress", () => {
  const motion = createDevicePathMotion({
    points: [
      [0, 0, 0],
      [4, 0, 2],
      [8, 0, 0],
    ],
    closed: false,
    speed: 0.02,
  });

  const sample = motion.sample(0.25);

  assert.equal(sample.position.isVector3, true);
  assert.equal(sample.tangent.isVector3, true);
  assert.ok(sample.tangent.length() > 0);
});

test("createDevicePathMotion exposes normalized actions in route order", () => {
  const motion = createDevicePathMotion({
    points: [
      [0, 0, 0],
      [10, 0, 0],
      [20, 0, 0],
    ],
    closed: false,
    speed: 2,
    actions: [
      { type: "pause", pointIndex: 1, durationSeconds: 2 },
      { type: "turn", pointIndex: 1, angle: 90 },
      { type: "pause", pointIndex: 2, durationSeconds: 1 },
    ],
  });

  assert.deepEqual(motion.actions, [
    { type: "pause", pointIndex: 1, durationSeconds: 2, order: 0, progress: 0.5 },
    { type: "turn", pointIndex: 1, angle: 90, order: 1, progress: 0.5 },
    { type: "pause", pointIndex: 2, durationSeconds: 1, order: 2, progress: 1 },
  ]);
});
