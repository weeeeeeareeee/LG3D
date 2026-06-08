import * as THREE from "three";

export function normalizeDeviceModelOrigin(model) {
  const originalPosition = model.position.clone();
  const originalQuaternion = model.quaternion.clone();
  const originalScale = model.scale.clone();

  model.position.set(0, 0, 0);
  model.quaternion.identity();
  model.scale.set(1, 1, 1);
  model.updateWorldMatrix(true, true);

  const bounds = new THREE.Box3().setFromObject(model);
  if (!bounds.isEmpty()) {
    const center = bounds.getCenter(new THREE.Vector3());
    const offset = new THREE.Vector3(center.x, bounds.min.y, center.z);
    model.children.forEach((child) => {
      child.position.sub(offset);
    });
  }

  model.position.copy(originalPosition);
  model.quaternion.copy(originalQuaternion);
  model.scale.copy(originalScale);
  model.updateWorldMatrix(true, true);
}
