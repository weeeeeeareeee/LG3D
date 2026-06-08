export function resolveDeviceCameraFocusTarget(deviceScene) {
  const basePosition = deviceScene.position;
  const currentPosition = deviceScene.currentPosition ?? basePosition;
  const translation = [
    currentPosition[0] - basePosition[0],
    currentPosition[1] - basePosition[1],
    currentPosition[2] - basePosition[2],
  ];

  const baseFocusTarget = deviceScene.focusTarget ?? [
    deviceScene.position[0],
    deviceScene.position[1] + ((deviceScene.scale ?? 4) * 0.4),
    deviceScene.position[2],
  ];
  return [
    baseFocusTarget[0] + translation[0],
    baseFocusTarget[1] + translation[1],
    baseFocusTarget[2] + translation[2],
  ];
}
