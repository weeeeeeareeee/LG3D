import {
  computed,
  ref,
  watchEffect,
} from "vue";
import dashboardData from "./dashboardData.js";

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

function cloneDevice(device) {
  return {
    ...device,
    marker: device.marker ? {
      ...device.marker,
      position: { ...device.marker.position },
      focus: { ...device.marker.focus },
    } : null,
    scene: device.scene ? {
      position: [...device.scene.position],
      rotation: [...device.scene.rotation],
      scale: device.scene.scale,
      focusTarget: device.scene.focusTarget ? [...device.scene.focusTarget] : null,
      cameraOffset: device.scene.cameraOffset ? [...device.scene.cameraOffset] : null,
      path: cloneScenePath(device.scene.path),
    } : null,
  };
}

export function getOnlineDevices(devices) {
  return devices.filter((device) => device.state === "run");
}

export function resolveSelectedDeviceId(devices, currentId = null) {
  const onlineDevices = getOnlineDevices(devices);
  if (!onlineDevices.length) return null;
  if (onlineDevices.some((device) => device.id === currentId)) return currentId;
  return onlineDevices[0].id;
}

export function createHudDeviceState(initialDevices) {
  const devices = ref(initialDevices.map(cloneDevice));
  const selectedDeviceId = ref(resolveSelectedDeviceId(devices.value));
  const onlineDevices = computed(() => getOnlineDevices(devices.value));
  const selectedDevice = computed(() => (
    onlineDevices.value.find((device) => device.id === selectedDeviceId.value) ?? null
  ));
  const selectedDeviceScreenPosition = ref(null);
  const selectedDeviceFocusFrame = ref(null);

  watchEffect(() => {
    if (selectedDeviceId.value !== null) {
      const nextSelectedId = resolveSelectedDeviceId(devices.value, selectedDeviceId.value);
      if (nextSelectedId !== selectedDeviceId.value) {
        selectedDeviceId.value = nextSelectedId;
      }
    }

    if (!selectedDevice.value) {
      selectedDeviceScreenPosition.value = null;
      selectedDeviceFocusFrame.value = null;
    }
  });

  function selectDevice(deviceId) {
    selectedDeviceId.value = resolveSelectedDeviceId(devices.value, deviceId);
  }

  function clearSelectedDevice() {
    selectedDeviceId.value = null;
  }

  function pauseDevice(deviceId) {
    const device = devices.value.find((item) => item.id === deviceId);
    if (!device) return;
    device.state = "pause";
  }

  function setSelectedDeviceScreenPosition(position) {
    selectedDeviceScreenPosition.value = position ? { ...position } : null;
  }

  function setSelectedDeviceFocusFrame(focusFrame) {
    selectedDeviceFocusFrame.value = focusFrame ? { ...focusFrame } : null;
  }

  return {
    devices,
    onlineDevices,
    selectedDeviceId,
    selectedDevice,
    selectedDeviceScreenPosition,
    selectedDeviceFocusFrame,
    selectDevice,
    clearSelectedDevice,
    pauseDevice,
    setSelectedDeviceScreenPosition,
    setSelectedDeviceFocusFrame,
  };
}

const hudDeviceState = createHudDeviceState(dashboardData.devices);

export const devices = hudDeviceState.devices;
export const onlineDevices = hudDeviceState.onlineDevices;
export const selectedDeviceId = hudDeviceState.selectedDeviceId;
export const selectedDevice = hudDeviceState.selectedDevice;
export const selectedDeviceScreenPosition = hudDeviceState.selectedDeviceScreenPosition;
export const selectedDeviceFocusFrame = hudDeviceState.selectedDeviceFocusFrame;
export const selectDevice = hudDeviceState.selectDevice;
export const clearSelectedDevice = hudDeviceState.clearSelectedDevice;
export const pauseDevice = hudDeviceState.pauseDevice;
export const setSelectedDeviceScreenPosition = hudDeviceState.setSelectedDeviceScreenPosition;
export const setSelectedDeviceFocusFrame = hudDeviceState.setSelectedDeviceFocusFrame;
