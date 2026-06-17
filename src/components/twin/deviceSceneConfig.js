export const DEVICE_MODEL_DEFS = Object.freeze([
  {
    id: "scene-device-robot",
    type: "robot",
    url: "/glb/device/robot-walk.glb",
    position: [-0.708, 0.042, 1.869],
    rotation: [0, Math.PI * 0.12, 0],
    scale: 0.6,
  },
  {
    id: "scene-device-dog",
    type: "dog",
    url: "/glb/device/dogbot.glb",
    position: [-1.147, 0.043, 0.462],
    rotation: [0, -Math.PI * 0.2, 0],
    scale: 0.6,
  },
  {
    id: "scene-device-uav",
    type: "uav",
    url: "/glb/device/uav.glb",
    position: [-0.538, 5.2, 0.241],
    rotation: [0, Math.PI * 0.34, 0],
    scale: 0.6,
  },
]);
