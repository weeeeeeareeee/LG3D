function resolveBaseRobotCardFocus(marker) {
  return marker?.focus ?? {
    x: 0,
    y: 32,
    w: 82,
    h: 48,
    connector: 104,
  };
}

export function resolveRobotCardFocusFrame(marker, projectedFocusFrame = null) {
  const baseFocus = resolveBaseRobotCardFocus(marker);
  if (!projectedFocusFrame) {
    return { ...baseFocus };
  }

  const centerX = baseFocus.x + (baseFocus.w / 2);
  const centerY = baseFocus.y + (baseFocus.h / 2);
  const width = projectedFocusFrame.w ?? baseFocus.w;
  const height = projectedFocusFrame.h ?? baseFocus.h;

  return {
    x: centerX - (width / 2),
    y: centerY - (height / 2),
    w: width,
    h: height,
    connector: baseFocus.connector,
  };
}

export function resolveRobotCardAnchor(focusFrameOrMarker) {
  const focus = focusFrameOrMarker?.focus ?? focusFrameOrMarker;
  if (!focus) {
    return {
      x: 165,
      y: 64,
    };
  }

  return {
    x: focus.x + (focus.w / 2),
    y: focus.y + (focus.h / 2),
  };
}

export function resolveRobotCardStyle(marker, screenPosition, projectedFocusFrame = null) {
  if (!marker) return {};

  const focusFrame = resolveRobotCardFocusFrame(marker, projectedFocusFrame);
  const anchor = resolveRobotCardAnchor(focusFrame);
  const transform = `translate(-${anchor.x}px, -${anchor.y}px)`;

  if (screenPosition) {
    return {
      top: `${screenPosition.y}px`,
      left: `${screenPosition.x}px`,
      position: "fixed",
      transform,
    };
  }

  return {
    top: `${marker.position.top}%`,
    left: `${marker.position.left}%`,
    position: "absolute",
    transform,
  };
}
