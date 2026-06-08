import test from "node:test";
import assert from "node:assert/strict";

import {
  BUILDING_HIGHLIGHT,
  resolveBuildingHighlight,
} from "./buildingHighlightState.js";

test("resolveBuildingHighlight prefers selected over hovered", () => {
  assert.equal(
    resolveBuildingHighlight({
      buildingId: "building-a",
      hoveredBuildingId: "building-a",
      selectedBuildingId: "building-a",
    }),
    BUILDING_HIGHLIGHT.SELECTED,
  );
});

test("resolveBuildingHighlight returns hovered state for hover-only target", () => {
  assert.equal(
    resolveBuildingHighlight({
      buildingId: "building-b",
      hoveredBuildingId: "building-b",
      selectedBuildingId: null,
    }),
    BUILDING_HIGHLIGHT.HOVERED,
  );
});

test("resolveBuildingHighlight returns idle for non-active building", () => {
  assert.equal(
    resolveBuildingHighlight({
      buildingId: "building-c",
      hoveredBuildingId: "building-a",
      selectedBuildingId: "building-b",
    }),
    BUILDING_HIGHLIGHT.IDLE,
  );
});

test("resolveBuildingHighlight returns idle when hover and selected are cleared", () => {
  assert.equal(
    resolveBuildingHighlight({
      buildingId: "building-a",
      hoveredBuildingId: null,
      selectedBuildingId: null,
    }),
    BUILDING_HIGHLIGHT.IDLE,
  );
});
