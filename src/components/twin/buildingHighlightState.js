export const BUILDING_HIGHLIGHT = Object.freeze({
  IDLE: "idle",
  HOVERED: "hovered",
});

export function resolveBuildingHighlight({
  buildingId,
  hoveredBuildingId,
}) {
  if (buildingId === hoveredBuildingId) {
    return BUILDING_HIGHLIGHT.HOVERED;
  }

  return BUILDING_HIGHLIGHT.IDLE;
}
