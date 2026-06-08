import * as THREE from "three";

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

export function createDevicePathMotion(path) {
  const points = path.points.map((point) => new THREE.Vector3(...point));
  const curve = new THREE.CatmullRomCurve3(points, path.closed, "centripetal");
  const length = curve.getLength();

  return {
    curve,
    closed: path.closed,
    speed: path.speed,
    tubeRadius: path.tubeRadius ?? 0.18,
    length,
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
