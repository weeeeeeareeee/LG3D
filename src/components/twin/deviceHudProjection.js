import * as THREE from "three";

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function toScreenPoint(point, camera, viewport) {
  const projected = point.clone().project(camera);
  return {
    x: ((projected.x + 1) / 2) * viewport.width,
    y: ((1 - projected.y) / 2) * viewport.height,
    z: projected.z,
  };
}

export function resolveDeviceScreenFrame(bounds, camera, viewport, options = {}) {
  if (!bounds || bounds.isEmpty() || !camera || !viewport?.width || !viewport?.height) {
    return null;
  }

  const corners = [
    new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.min.z),
    new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.max.z),
    new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.min.z),
    new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.max.z),
    new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.min.z),
    new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.max.z),
    new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.min.z),
    new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.max.z),
  ];

  const screenPoints = corners.map((point) => toScreenPoint(point, camera, viewport));
  if (screenPoints.every((point) => point.z > 1)) {
    return null;
  }

  const minX = Math.min(...screenPoints.map((point) => point.x));
  const maxX = Math.max(...screenPoints.map((point) => point.x));
  const minY = Math.min(...screenPoints.map((point) => point.y));
  const maxY = Math.max(...screenPoints.map((point) => point.y));
  const padding = options.padding ?? 12;
  const minWidth = options.minWidth ?? 72;
  const minHeight = options.minHeight ?? 48;
  const maxWidth = options.maxWidth ?? 140;
  const maxHeight = options.maxHeight ?? 96;
  const width = clamp(Math.round((maxX - minX) + (padding * 2)), minWidth, maxWidth);
  const height = clamp(Math.round((maxY - minY) + (padding * 2)), minHeight, maxHeight);

  return {
    screenPosition: {
      x: Math.round((minX + maxX) / 2),
      y: Math.round((minY + maxY) / 2),
    },
    focusFrame: {
      w: width,
      h: height,
    },
  };
}
