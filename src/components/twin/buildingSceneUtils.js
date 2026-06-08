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

export function createGlowBandLayout(
  bounds,
  {
    spread = 4,
    groundHeight = 1.5,
    groundLift = 0.2,
  } = {},
) {
  const width = bounds.max.x - bounds.min.x;
  const height = bounds.max.y - bounds.min.y;
  const depth = bounds.max.z - bounds.min.z;
  const centerX = (bounds.min.x + bounds.max.x) * 0.5;
  const centerY = (bounds.min.y + bounds.max.y) * 0.5;
  const centerZ = (bounds.min.z + bounds.max.z) * 0.5;
  const groundY = bounds.min.y + (groundHeight * 0.5) + groundLift;

  return {
    verticalBands: [
      {
        axis: "z",
        innerSign: 1,
        size: new THREE.Vector3(width, height, spread),
        center: new THREE.Vector3(centerX, centerY, bounds.min.z - (spread * 0.5)),
      },
      {
        axis: "z",
        innerSign: -1,
        size: new THREE.Vector3(width, height, spread),
        center: new THREE.Vector3(centerX, centerY, bounds.max.z + (spread * 0.5)),
      },
      {
        axis: "x",
        innerSign: 1,
        size: new THREE.Vector3(spread, height, depth),
        center: new THREE.Vector3(bounds.min.x - (spread * 0.5), centerY, centerZ),
      },
      {
        axis: "x",
        innerSign: -1,
        size: new THREE.Vector3(spread, height, depth),
        center: new THREE.Vector3(bounds.max.x + (spread * 0.5), centerY, centerZ),
      },
    ],
    groundBands: [
      {
        axis: "z",
        innerSign: 1,
        size: new THREE.Vector3(width, groundHeight, spread),
        center: new THREE.Vector3(centerX, groundY, bounds.min.z - (spread * 0.5)),
      },
      {
        axis: "z",
        innerSign: -1,
        size: new THREE.Vector3(width, groundHeight, spread),
        center: new THREE.Vector3(centerX, groundY, bounds.max.z + (spread * 0.5)),
      },
      {
        axis: "x",
        innerSign: 1,
        size: new THREE.Vector3(spread, groundHeight, depth),
        center: new THREE.Vector3(bounds.min.x - (spread * 0.5), groundY, centerZ),
      },
      {
        axis: "x",
        innerSign: -1,
        size: new THREE.Vector3(spread, groundHeight, depth),
        center: new THREE.Vector3(bounds.max.x + (spread * 0.5), groundY, centerZ),
      },
    ],
  };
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
