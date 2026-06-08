import * as THREE from "three";

export function getLabelAnchorPosition(bounds, labelOffset = 0) {
  const center = bounds.getCenter(new THREE.Vector3());
  return new THREE.Vector3(center.x, bounds.max.y + labelOffset, center.z);
}

export function createGlowDimensions(bounds, scale = 1.06) {
  const size = bounds.getSize(new THREE.Vector3()).multiplyScalar(scale);
  const center = bounds.getCenter(new THREE.Vector3());
  return { size, center };
}

export function resolveInteractiveBuildingRoot(object) {
  let current = object;

  while (current) {
    if (current.userData?.buildingId) {
      return current;
    }

    current = current.parent ?? null;
  }

  return null;
}
