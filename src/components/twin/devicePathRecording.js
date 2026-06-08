import * as THREE from "three";

export const GROUND_PATH_HEIGHT = 0.04;
export const UAV_PATH_HEIGHT = 12.8;

function roundCoordinate(value) {
  return Number(value.toFixed(3));
}

export function resolveRecordedPathHeight(deviceType) {
  return deviceType === "uav" ? UAV_PATH_HEIGHT : GROUND_PATH_HEIGHT;
}

export function appendRecordedPathPoint(points, hitPoint, deviceType) {
  return [
    ...points,
    [
      roundCoordinate(hitPoint.x),
      resolveRecordedPathHeight(deviceType),
      roundCoordinate(hitPoint.z),
    ],
  ];
}

export function undoRecordedPathPoint(points) {
  return points.slice(0, -1);
}

export function clearRecordedPathPoints() {
  return [];
}

export function resolveRecordedPathPreviewPoints(points, options = {}) {
  const vectors = points.map((point) => new THREE.Vector3(...point));
  if (vectors.length < 2) {
    return vectors;
  }

  const curve = new THREE.CatmullRomCurve3(vectors, options.closed ?? false, "centripetal");
  const totalSegments = Math.max((vectors.length - 1) * (options.segmentsPerSpan ?? 12), 24);
  return curve.getPoints(totalSegments);
}

export function finalizeRecordedPath(points, existingPath = null, options = {}) {
  return {
    points: points.map((point) => [...point]),
    closed: options.closed ?? false,
    speed: existingPath?.speed ?? 2.4,
    tubeRadius: existingPath?.tubeRadius ?? 0.18,
  };
}
