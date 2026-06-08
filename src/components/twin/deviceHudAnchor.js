import * as THREE from "three";

export function resolveDeviceHudAnchorWorld(bounds) {
  if (!bounds || bounds.isEmpty()) {
    return new THREE.Vector3();
  }

  return bounds.getCenter(new THREE.Vector3());
}
