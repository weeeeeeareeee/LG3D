import * as THREE from "three";

export function getLabelAnchorPosition(bounds, labelOffset = 0) {
  const center = bounds.getCenter(new THREE.Vector3());
  return new THREE.Vector3(center.x, bounds.max.y + labelOffset, center.z);
}

export function collectOutlineMeshes(root) {
  if (!root) {
    return [];
  }

  const meshes = [];

  root.traverse((object) => {
    if (object.isMesh) {
      meshes.push(object);
    }
  });

  return meshes;
}

export function getHoverShellOffset(
  bounds,
  {
    ratio = 0.02,
    minOffset = 0.35,
    maxOffset = 1.1,
  } = {},
) {
  const size = bounds.getSize(new THREE.Vector3());
  const maxDimension = Math.max(size.x, size.y, size.z);
  return THREE.MathUtils.clamp(maxDimension * ratio, minOffset, maxOffset);
}

export function createHoverShadowLayers() {
  return [
    {
      color: "#0a46ff",
      opacity: 0.32,
      offsetScale: 1,
      feather: 0.68,
      glowIntensity: 2.1,
    },
  ];
}

export function createExpandedShellGeometry(sourceGeometry, offset) {
  const geometry = sourceGeometry.clone();
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");

  if (!positions || !normals) {
    return geometry;
  }

  for (let index = 0; index < positions.count; index += 1) {
    positions.setXYZ(
      index,
      positions.getX(index) + (normals.getX(index) * offset),
      positions.getY(index) + (normals.getY(index) * offset),
      positions.getZ(index) + (normals.getZ(index) * offset),
    );
  }

  positions.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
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
