import { DEVICE_MODEL_DEFS } from "./deviceSceneConfig.js";

function getTypeDefinitionMap() {
  return new Map(DEVICE_MODEL_DEFS.map((definition) => [definition.type, definition]));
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
      };
    })
    .filter(Boolean);
}
