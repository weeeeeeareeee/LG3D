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

export function normalizeRecordedPathActions(actions) {
  if (!Array.isArray(actions)) {
    return [];
  }

  return actions
    .map((action) => {
      const pointIndex = Number.parseInt(action.pointIndex, 10);
      if (!Number.isInteger(pointIndex) || pointIndex < 0) {
        return null;
      }

      if (action.type === "turn") {
        const angle = Number.parseFloat(action.angle);
        if (!Number.isFinite(angle)) return null;

        return {
          type: "turn",
          pointIndex,
          angle,
        };
      }

      if (action.type === "pause") {
        const durationSeconds = Number.parseFloat(action.durationSeconds);
        if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return null;

        return {
          type: "pause",
          pointIndex,
          durationSeconds,
        };
      }

      return null;
    })
    .filter(Boolean);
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
  const nextPath = {
    points: points.map((point) => [...point]),
    closed: options.closed ?? false,
    speed: existingPath?.speed ?? 2.4,
    tubeRadius: existingPath?.tubeRadius ?? 0.18,
  };

  const actions = normalizeRecordedPathActions(options.actions);
  if (actions.length) {
    nextPath.actions = actions;
  }

  return nextPath;
}
