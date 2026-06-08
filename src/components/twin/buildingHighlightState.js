export const BUILDING_HIGHLIGHT = Object.freeze({
  IDLE: "idle",
  HOVERED: "hovered",
  SELECTED: "selected",
});

export function resolveBuildingHighlight({
  buildingId,
  hoveredBuildingId,
  selectedBuildingId,
}) {
  if (buildingId === selectedBuildingId) {
    return BUILDING_HIGHLIGHT.SELECTED;
  }

  if (buildingId === hoveredBuildingId) {
    return BUILDING_HIGHLIGHT.HOVERED;
  }

  return BUILDING_HIGHLIGHT.IDLE;
}
