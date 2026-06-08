import * as THREE from "three";

function createArrowRouteGeometry(options) {
  const arrowLength = options.arrowLength ?? 0.92;
  const arrowWidth = options.arrowWidth ?? 0.78;
  const shape = new THREE.Shape();

  // Traced from the provided SVG into a thick chevron arrow.
  shape.moveTo(-arrowLength * 0.36, arrowWidth * 0.5);
  shape.lineTo(arrowLength * 0.08, 0);
  shape.lineTo(-arrowLength * 0.36, -arrowWidth * 0.5);
  shape.lineTo(-arrowLength * 0.2, -arrowWidth * 0.68);
  shape.lineTo(arrowLength * 0.5, 0);
  shape.lineTo(-arrowLength * 0.2, arrowWidth * 0.68);
  shape.closePath();

  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, options.lift ?? 0.18, 0);
  return geometry;
}

export function createDevicePathTube(curve, options = {}) {
  const color = options.color ?? 0x2f8cff;
  const routeGroup = new THREE.Group();
  const length = curve.getLength();
  const spacing = options.arrowSpacing ?? Math.max((options.tubeRadius ?? 0.18) * 3.9, 0.82);
  const sampleCount = Math.max(Math.round(length / spacing), options.closed ? 10 : 6);
  const geometry = createArrowRouteGeometry({
    arrowLength: options.arrowLength ?? Math.max((options.tubeRadius ?? 0.18) * 2.8, 0.72),
    arrowWidth: options.arrowWidth ?? Math.max((options.tubeRadius ?? 0.18) * 3.2, 0.7),
    lift: options.lift ?? 0.18,
  });
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: options.emissiveIntensity ?? 1.35,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: options.opacity ?? 0.96,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const arrows = new THREE.InstancedMesh(geometry, material, sampleCount);
  const baseForward = new THREE.Vector3(1, 0, 0);
  const projectedTangent = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const tangent = new THREE.Vector3();

  for (let index = 0; index < sampleCount; index += 1) {
    const progress = options.closed
      ? index / sampleCount
      : index / Math.max(sampleCount - 1, 1);

    curve.getPointAt(progress, position);
    curve.getTangentAt(progress, tangent);
    projectedTangent.set(tangent.x, 0, tangent.z);

    if (projectedTangent.lengthSq() < 1e-6) {
      projectedTangent.copy(baseForward);
    } else {
      projectedTangent.normalize();
    }

    quaternion.setFromUnitVectors(baseForward, projectedTangent);
    matrix.compose(position, quaternion, scale);
    arrows.setMatrixAt(index, matrix);
  }

  arrows.instanceMatrix.needsUpdate = true;
  arrows.renderOrder = 20;
  arrows.userData.routeIcon = "svg-arrow";
  routeGroup.add(arrows);
  routeGroup.renderOrder = 20;
  return routeGroup;
}
