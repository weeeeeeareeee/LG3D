import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";

import {
  GROUND_PATH_HEIGHT,
  UAV_PATH_HEIGHT,
  appendRecordedPathPoint,
  clearRecordedPathPoints,
  finalizeRecordedPath,
  normalizeRecordedPathActions,
  resolveRecordedPathHeight,
  resolveRecordedPathPreviewPoints,
  undoRecordedPathPoint,
} from "./devicePathRecording.js";

test("resolveRecordedPathHeight uses shared ground height and dedicated uav height", () => {
  assert.equal(resolveRecordedPathHeight("robot"), GROUND_PATH_HEIGHT);
  assert.equal(resolveRecordedPathHeight("dog"), GROUND_PATH_HEIGHT);
  assert.equal(resolveRecordedPathHeight("uav"), UAV_PATH_HEIGHT);
});

test("appendRecordedPathPoint normalizes clicked ground points into device path coordinates", () => {
  const points = appendRecordedPathPoint([], new THREE.Vector3(12.3456, 0, -8.7654), "robot");

  assert.deepEqual(points, [[12.346, GROUND_PATH_HEIGHT, -8.765]]);
});

test("appendRecordedPathPoint uses the uav height layer for uav routes", () => {
  const points = appendRecordedPathPoint([], new THREE.Vector3(-4, 0, 9), "uav");

  assert.deepEqual(points, [[-4, UAV_PATH_HEIGHT, 9]]);
});

test("undoRecordedPathPoint removes the latest recorded point", () => {
  assert.deepEqual(
    undoRecordedPathPoint([
      [1, GROUND_PATH_HEIGHT, 2],
      [3, GROUND_PATH_HEIGHT, 4],
    ]),
    [[1, GROUND_PATH_HEIGHT, 2]],
  );
});

test("clearRecordedPathPoints resets the recorder", () => {
  assert.deepEqual(clearRecordedPathPoints(), []);
});

test("resolveRecordedPathPreviewPoints samples a smooth preview curve from recorded points", () => {
  const previewPoints = resolveRecordedPathPreviewPoints([
    [0, GROUND_PATH_HEIGHT, 0],
    [10, GROUND_PATH_HEIGHT, 2],
    [20, GROUND_PATH_HEIGHT, 0],
  ]);

  assert.ok(previewPoints.length > 3);
  assert.deepEqual(previewPoints[0].toArray().map((value) => Number(value.toFixed(3))), [0, GROUND_PATH_HEIGHT, 0]);
  assert.deepEqual(previewPoints.at(-1).toArray().map((value) => Number(value.toFixed(3))), [20, GROUND_PATH_HEIGHT, 0]);
});

test("resolveRecordedPathPreviewPoints can preview closed loops", () => {
  const previewPoints = resolveRecordedPathPreviewPoints([
    [0, GROUND_PATH_HEIGHT, 0],
    [10, GROUND_PATH_HEIGHT, 2],
    [20, GROUND_PATH_HEIGHT, 0],
  ], { closed: true });

  assert.ok(previewPoints.length > 3);
  assert.deepEqual(previewPoints[0].toArray().map((value) => Number(value.toFixed(3))), [0, GROUND_PATH_HEIGHT, 0]);
});

test("finalizeRecordedPath keeps recorded points and preserves path tuning", () => {
  assert.deepEqual(
    finalizeRecordedPath([
      [0, GROUND_PATH_HEIGHT, 0],
      [10, GROUND_PATH_HEIGHT, 2],
    ], {
      closed: true,
      speed: 2.4,
      tubeRadius: 0.18,
    }),
    {
      points: [
        [0, GROUND_PATH_HEIGHT, 0],
        [10, GROUND_PATH_HEIGHT, 2],
      ],
      closed: false,
      speed: 2.4,
      tubeRadius: 0.18,
    },
  );
});

test("finalizeRecordedPath can generate a closed loop", () => {
  assert.equal(
    finalizeRecordedPath([
      [0, GROUND_PATH_HEIGHT, 0],
      [10, GROUND_PATH_HEIGHT, 2],
    ], null, { closed: true }).closed,
    true,
  );
});

test("normalizeRecordedPathActions keeps supported turn and pause actions", () => {
  assert.deepEqual(
    normalizeRecordedPathActions([
      { type: "turn", pointIndex: "1", angle: "90" },
      { type: "pause", pointIndex: 2, durationSeconds: "3.5" },
      { type: "pause", pointIndex: 3, durationSeconds: 0 },
      { type: "unsupported", pointIndex: 0 },
    ]),
    [
      { type: "turn", pointIndex: 1, angle: 90 },
      { type: "pause", pointIndex: 2, durationSeconds: 3.5 },
    ],
  );
});

test("finalizeRecordedPath includes normalized robot actions when provided", () => {
  assert.deepEqual(
    finalizeRecordedPath([
      [0, GROUND_PATH_HEIGHT, 0],
      [10, GROUND_PATH_HEIGHT, 2],
    ], null, {
      closed: true,
      actions: [
        { type: "turn", pointIndex: 0, angle: -45 },
        { type: "pause", pointIndex: 1, durationSeconds: 2 },
      ],
    }),
    {
      points: [
        [0, GROUND_PATH_HEIGHT, 0],
        [10, GROUND_PATH_HEIGHT, 2],
      ],
      closed: true,
      speed: 2.4,
      tubeRadius: 0.18,
      actions: [
        { type: "turn", pointIndex: 0, angle: -45 },
        { type: "pause", pointIndex: 1, durationSeconds: 2 },
      ],
    },
  );
});
