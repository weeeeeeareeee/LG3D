import test from "node:test";
import assert from "node:assert/strict";

import {
  BUILDING_HIGHLIGHT,
  resolveBuildingHighlight,
} from "./buildingHighlightState.js";

test("resolveBuildingHighlight returns hovered for the active hovered building", () => {
  assert.equal(
    resolveBuildingHighlight({
      buildingId: "building-a",
      hoveredBuildingId: "building-a",
    }),
    BUILDING_HIGHLIGHT.HOVERED,
  );
});

test("resolveBuildingHighlight returns hovered state for hover-only target", () => {
  assert.equal(
    resolveBuildingHighlight({
      buildingId: "building-b",
      hoveredBuildingId: "building-b",
    }),
    BUILDING_HIGHLIGHT.HOVERED,
  );
});

test("resolveBuildingHighlight returns idle for non-active building", () => {
  assert.equal(
    resolveBuildingHighlight({
      buildingId: "building-c",
      hoveredBuildingId: "building-a",
    }),
    BUILDING_HIGHLIGHT.IDLE,
  );
});

test("resolveBuildingHighlight returns idle when hover is cleared", () => {
  assert.equal(
    resolveBuildingHighlight({
      buildingId: "building-a",
      hoveredBuildingId: null,
    }),
    BUILDING_HIGHLIGHT.IDLE,
  );
});
