import * as THREE from "three";

export function createDevicePathTube(curve, options = {}) {
  const color = options.color ?? 0x4fd8ff;
  const geometry = new THREE.TubeGeometry(
    curve,
    options.tubularSegments ?? 120,
    options.tubeRadius ?? 0.18,
    options.radialSegments ?? 8,
    options.closed ?? true,
  );

  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: options.emissiveIntensity ?? 1.1,
    roughness: 0.35,
    metalness: 0.1,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 7;
  return mesh;
}
