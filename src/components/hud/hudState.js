import {
  computed,
  ref,
  watchEffect,
} from "vue";
import dashboardData from "./dashboardData.js";
import { normalizeRecordedPathActions } from "../twin/devicePathRecording.js";

export const DEVICE_SCENE_PATH_STORAGE_KEY = "twin.deviceScenePaths.v1";

function cloneScenePath(path) {
  if (!path || !Array.isArray(path.points) || !path.points.every(Array.isArray)) {
    return null;
  }

  const nextPath = {
    points: path.points.map((point) => [...point]),
    closed: path.closed,
    speed: path.speed,
    tubeRadius: path.tubeRadius,
  };

  const actions = normalizeRecordedPathActions(path.actions);
  if (actions.length) {
    nextPath.actions = actions;
  }

  return nextPath;
}

function cloneDevice(device) {
  return {
    ...device,
    actionPaused: device.actionPaused ?? device.state === "pause",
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

function normalizeRouteProgress(progress) {
  const nextProgress = Number(progress);
  if (!Number.isFinite(nextProgress)) return 0;
  return Math.round(Math.min(100, Math.max(0, nextProgress)));
}

export function getOnlineDevices(devices) {
  return devices.filter((device) => isDeviceOnline(device));
}

export function isDeviceOnline(device) {
  return device?.state !== "shutdown" && device?.state !== "offline" && device?.state !== "off";
}

export function resolveSelectedDeviceId(devices, currentId = null) {
  const onlineDevices = getOnlineDevices(devices);
  if (!onlineDevices.length) return null;
  if (onlineDevices.some((device) => device.id === currentId)) return currentId;
  return onlineDevices[0].id;
}

function getDefaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readStoredDeviceScenePaths(storage = getDefaultStorage()) {
  if (!storage) return {};

  try {
    const storedValue = storage.getItem(DEVICE_SCENE_PATH_STORAGE_KEY);
    const storedPaths = storedValue ? JSON.parse(storedValue) : {};

    if (!storedPaths || typeof storedPaths !== "object" || Array.isArray(storedPaths)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(storedPaths)
        .map(([deviceId, path]) => [deviceId, cloneScenePath(path)])
        .filter(([, path]) => path),
    );
  } catch {
    return {};
  }
}

export function saveDeviceScenePathToStorage(deviceId, path, storage = getDefaultStorage()) {
  const nextPath = cloneScenePath(path);
  if (!deviceId || !nextPath || !storage) return false;

  const storedPaths = readStoredDeviceScenePaths(storage);
  storedPaths[deviceId] = nextPath;
  storage.setItem(DEVICE_SCENE_PATH_STORAGE_KEY, JSON.stringify(storedPaths));
  return true;
}

export function applyStoredDeviceScenePaths(devices, storedPaths) {
  Object.entries(storedPaths).forEach(([deviceId, path]) => {
    updateDeviceScenePathInState(devices, deviceId, path);
  });

  return devices;
}

export function updateDeviceScenePathInState(devices, deviceId, path) {
  const device = devices.find((item) => item.id === deviceId);
  const nextPath = cloneScenePath(path);

  if (!device?.scene || !nextPath?.points?.length) {
    return;
  }

  const previousPosition = Array.isArray(device.scene.position)
    ? device.scene.position
    : [0, 0, 0];
  const previousFocusTarget = Array.isArray(device.scene.focusTarget)
    ? device.scene.focusTarget
    : null;
  const nextPosition = [...nextPath.points[0]];
  const focusOffset = previousFocusTarget
    ? previousFocusTarget.map((value, index) => value - (previousPosition[index] ?? 0))
    : null;

  device.scene.path = nextPath;
  device.scene.position = nextPosition;

  if (focusOffset) {
    device.scene.focusTarget = nextPosition.map((value, index) => value + focusOffset[index]);
  }
}

export function createHudDeviceState(initialDevices) {
  const devices = ref(applyStoredDeviceScenePaths(
    initialDevices.map(cloneDevice),
    readStoredDeviceScenePaths(),
  ));
  const selectedDeviceId = ref(null);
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

  function pauseDeviceAction(deviceId) {
    const device = devices.value.find((item) => item.id === deviceId);
    if (!device) return;
    device.actionPaused = !device.actionPaused;
  }

  function shutdownDevice(deviceId) {
    const device = devices.value.find((item) => item.id === deviceId);
    if (!device) return;
    device.state = "shutdown";
    device.actionPaused = false;
  }

  function setSelectedDeviceScreenPosition(position) {
    selectedDeviceScreenPosition.value = position ? { ...position } : null;
  }

  function setSelectedDeviceFocusFrame(focusFrame) {
    selectedDeviceFocusFrame.value = focusFrame ? { ...focusFrame } : null;
  }

  function setDeviceRouteProgress(deviceId, progress) {
    const device = devices.value.find((item) => item.id === deviceId);
    if (!device?.marker) return;
    device.marker.progress = normalizeRouteProgress(progress);
  }

  function updateDeviceScenePath(deviceId, path) {
    updateDeviceScenePathInState(devices.value, deviceId, path);
  }

  function updateSelectedDeviceScenePath(path) {
    if (selectedDeviceId.value === null) return;
    updateDeviceScenePath(selectedDeviceId.value, path);
  }

  function saveSelectedDeviceScenePath(path) {
    if (selectedDeviceId.value === null) return false;
    updateSelectedDeviceScenePath(path);
    return saveDeviceScenePathToStorage(selectedDeviceId.value, path);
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
    pauseDeviceAction,
    shutdownDevice,
    setSelectedDeviceScreenPosition,
    setSelectedDeviceFocusFrame,
    setDeviceRouteProgress,
    updateDeviceScenePath,
    updateSelectedDeviceScenePath,
    saveSelectedDeviceScenePath,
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
export const pauseDeviceAction = hudDeviceState.pauseDeviceAction;
export const shutdownDevice = hudDeviceState.shutdownDevice;
export const setSelectedDeviceScreenPosition = hudDeviceState.setSelectedDeviceScreenPosition;
export const setSelectedDeviceFocusFrame = hudDeviceState.setSelectedDeviceFocusFrame;
export const setDeviceRouteProgress = hudDeviceState.setDeviceRouteProgress;
export const updateDeviceScenePath = hudDeviceState.updateDeviceScenePath;
export const updateSelectedDeviceScenePath = hudDeviceState.updateSelectedDeviceScenePath;
export const saveSelectedDeviceScenePath = hudDeviceState.saveSelectedDeviceScenePath;
