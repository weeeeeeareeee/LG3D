import * as THREE from "three";
import { normalizeRecordedPathActions } from "./devicePathRecording.js";

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function advanceDevicePathProgress(progress, deltaProgress, closed) {
  const next = progress + deltaProgress;
  if (closed) {
    return ((next % 1) + 1) % 1;
  }

  return clamp(next, 0, 1);
}

function resolveActionProgresses(points, closed) {
  if (!points.length) return [];

  const distances = [0];
  let totalDistance = 0;

  points.slice(1).forEach((point, index) => {
    totalDistance += points[index].distanceTo(point);
    distances.push(totalDistance);
  });

  if (closed && points.length > 1) {
    totalDistance += points.at(-1).distanceTo(points[0]);
  }

  return distances.map((distance, index) => {
    if (!totalDistance) return 0;
    if (!closed && index === points.length - 1) return 1;
    return distance / totalDistance;
  });
}

function resolvePathActions(path, points) {
  const actionProgresses = resolveActionProgresses(points, path.closed);

  return normalizeRecordedPathActions(path.actions)
    .map((action, order) => {
      if (action.pointIndex >= points.length) return null;

      return {
        ...action,
        order,
        progress: actionProgresses[action.pointIndex] ?? 0,
      };
    })
    .filter(Boolean)
    .sort((left, right) => (
      (left.progress - right.progress) || (left.order - right.order)
    ));
}

export function createDevicePathMotion(path) {
  const points = path.points.map((point) => new THREE.Vector3(...point));
  const curve = new THREE.CatmullRomCurve3(points, path.closed, "centripetal");
  const length = curve.getLength();
  const actions = resolvePathActions(path, points);

  return {
    curve,
    closed: path.closed,
    speed: path.speed,
    tubeRadius: path.tubeRadius ?? 0.18,
    length,
    actions,
    sample(progress) {
      const clampedProgress = advanceDevicePathProgress(progress, 0, path.closed);
      const position = curve.getPointAt(clampedProgress);
      const tangent = curve.getTangentAt(clampedProgress).normalize();

      return {
        position,
        tangent,
      };
    },
    resolveDeltaProgress(deltaSeconds) {
      if (!length || !Number.isFinite(length)) {
        return 0;
      }

      return (path.speed * deltaSeconds) / length;
    },
  };
}
