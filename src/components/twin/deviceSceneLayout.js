import { DEVICE_MODEL_DEFS } from "./deviceSceneConfig.js";

function getTypeDefinitionMap() {
  return new Map(DEVICE_MODEL_DEFS.map((definition) => [definition.type, definition]));
}

function cloneScenePath(path) {
  if (!path || !Array.isArray(path.points) || !path.points.every(Array.isArray)) {
    return null;
  }

  return {
    points: path.points.map((point) => [...point]),
    closed: path.closed,
    speed: path.speed,
    tubeRadius: path.tubeRadius,
  };
}

export function buildDeviceSceneEntries(devices) {
  const definitionByType = getTypeDefinitionMap();

  return devices
    .filter((device) => device.state === "run")
    .map((device) => {
      const typeDefinition = definitionByType.get(device.type);
      if (!typeDefinition || !device.scene) {
        return null;
      }

      return {
        deviceId: device.id,
        name: device.name,
        type: device.type,
        url: typeDefinition.url,
        position: [...device.scene.position],
        rotation: [...device.scene.rotation],
        scale: device.scene.scale,
        focusTarget: device.scene.focusTarget ? [...device.scene.focusTarget] : null,
        cameraOffset: device.scene.cameraOffset ? [...device.scene.cameraOffset] : null,
        path: cloneScenePath(device.scene.path),
      };
    })
    .filter(Boolean);
}
