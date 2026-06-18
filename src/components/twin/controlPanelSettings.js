export const CONTROL_PANEL_TABS = Object.freeze([
  { id: "camera", label: "相机" },
  { id: "device", label: "设备" },
  { id: "material", label: "材质" },
  { id: "transition", label: "切换" },
  { id: "outline", label: "描边" },
]);

export const DEFAULT_CONTROL_PANEL_SETTINGS = Object.freeze({
  camera: Object.freeze({
    position: Object.freeze([-126.32, 87.5, 185.16]),
    target: Object.freeze([-41.16, 20.05, 96.96]),
    fov: 45,
    near: 0.1,
    far: 1000,
  }),
  device: Object.freeze({
    outsideRobotScaleMultiplier: 7.5,
    outsideDogScaleMultiplier: 2.9,
    outsideUavScaleMultiplier: 2.9,
    insideRobotScaleMultiplier: 3.5,
  }),
  material: Object.freeze({
    wallColor: "#43a4fe",
    wallOpacity: 0.7,
    scanColor: "#00aaff",
    scanSpeed: 0.2,
    scanWidth: 0.02,
    scanInterval: 1,
    exposure: 1,
  }),
  transition: Object.freeze({
    mode: "push-fade",
    durationMs: 1200,
    overlayIntensity: 0.72,
    easePower: 2.2,
    pushDistance: 12,
    pushHeight: 5,
    scanWidth: 0.18,
    scanSpeed: 1,
  }),
  outline: Object.freeze({
    visibleEdgeColor: "#4d57fd",
    hiddenEdgeColor: "#8a90f3",
    edgeGlow: 2,
    edgeThickness: 1,
    edgeStrength: 4,
    pulsePeriod: 100,
  }),
});

export function getControlPanelTabLabel(tabId) {
  return CONTROL_PANEL_TABS.find((tab) => tab.id === tabId)?.label ?? tabId;
}

export function cloneControlPanelSettings(settings = DEFAULT_CONTROL_PANEL_SETTINGS) {
  return Object.fromEntries(
    Object.entries(settings).map(([category, values]) => [
      category,
      Object.fromEntries(
        Object.entries(values).map(([key, value]) => [
          key,
          Array.isArray(value) ? [...value] : value,
        ]),
      ),
    ]),
  );
}

function coerceSettingValue(value, fallback) {
  if (Array.isArray(fallback)) {
    return Array.isArray(value) && value.length === fallback.length
      ? value.map((item, index) => {
        const nextValue = Number(item);
        return Number.isFinite(nextValue) ? nextValue : fallback[index];
      })
      : [...fallback];
  }

  if (typeof fallback === "number") {
    const nextValue = Number(value);
    return Number.isFinite(nextValue) ? nextValue : fallback;
  }

  if (typeof fallback === "string") {
    return typeof value === "string" ? value : fallback;
  }

  return value ?? fallback;
}

function normalizeLegacyControlPanelSettings(partialSettings) {
  if (!partialSettings || typeof partialSettings !== "object" || Array.isArray(partialSettings)) {
    return partialSettings;
  }

  const device = partialSettings.device;
  if (!device || typeof device !== "object" || Array.isArray(device)) {
    return partialSettings;
  }

  const normalizedDevice = { ...device };
  if (
    Object.hasOwn(device, "robotScaleMultiplier")
    && !Object.hasOwn(normalizedDevice, "outsideRobotScaleMultiplier")
  ) {
    normalizedDevice.outsideRobotScaleMultiplier = device.robotScaleMultiplier;
  }
  if (
    Object.hasOwn(device, "robotScaleMultiplier")
    && !Object.hasOwn(normalizedDevice, "insideRobotScaleMultiplier")
  ) {
    normalizedDevice.insideRobotScaleMultiplier = device.robotScaleMultiplier;
  }
  if (
    Object.hasOwn(device, "dogScaleMultiplier")
    && !Object.hasOwn(normalizedDevice, "outsideDogScaleMultiplier")
  ) {
    normalizedDevice.outsideDogScaleMultiplier = device.dogScaleMultiplier;
  }
  if (
    Object.hasOwn(device, "uavScaleMultiplier")
    && !Object.hasOwn(normalizedDevice, "outsideUavScaleMultiplier")
  ) {
    normalizedDevice.outsideUavScaleMultiplier = device.uavScaleMultiplier;
  }

  return {
    ...partialSettings,
    device: normalizedDevice,
  };
}

export function mergeControlPanelSettings(baseSettings, partialSettings = {}) {
  const merged = cloneControlPanelSettings(baseSettings);
  const normalizedPartialSettings = normalizeLegacyControlPanelSettings(partialSettings);

  Object.entries(DEFAULT_CONTROL_PANEL_SETTINGS).forEach(([category, defaults]) => {
    const source = normalizedPartialSettings?.[category];
    if (!source || typeof source !== "object" || Array.isArray(source)) {
      return;
    }

    Object.entries(defaults).forEach(([key, fallback]) => {
      if (Object.hasOwn(source, key)) {
        merged[category][key] = coerceSettingValue(source[key], fallback);
      }
    });
  });

  return merged;
}

function stripInlineComment(line) {
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === "\"") {
      quoted = !quoted;
    }
    if (char === "#" && !quoted) {
      return line.slice(0, index).trimEnd();
    }
  }

  return line;
}

function parseScalar(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map((item) => parseScalar(item));
  }

  if (
    (trimmed.startsWith("\"") && trimmed.endsWith("\""))
    || (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }

  const numericValue = Number(trimmed);
  return Number.isFinite(numericValue) ? numericValue : trimmed;
}

export function parseControlPanelSettingsYaml(source) {
  const settings = {};
  let currentCategory = null;

  source.split(/\r?\n/).forEach((sourceLine) => {
    const line = stripInlineComment(sourceLine);
    if (!line.trim()) return;

    const categoryMatch = line.match(/^([A-Za-z][\w-]*):\s*$/);
    if (categoryMatch) {
      currentCategory = categoryMatch[1];
      settings[currentCategory] = {};
      return;
    }

    const valueMatch = line.match(/^\s{2}([A-Za-z][\w-]*):\s*(.*)$/);
    if (currentCategory && valueMatch) {
      settings[currentCategory][valueMatch[1]] = parseScalar(valueMatch[2]);
    }
  });

  return mergeControlPanelSettings(DEFAULT_CONTROL_PANEL_SETTINGS, settings);
}

function formatScalar(value) {
  if (Array.isArray(value)) {
    return `[${value.map(formatScalar).join(", ")}]`;
  }

  if (typeof value === "number") {
    return Number.isInteger(value) ? `${value}` : `${Number(value.toFixed(4))}`;
  }

  return JSON.stringify(value);
}

export function stringifyControlPanelSettingsYaml(settings) {
  const normalized = mergeControlPanelSettings(
    DEFAULT_CONTROL_PANEL_SETTINGS,
    settings,
  );
  const lines = [
    "# LG3D control panel settings",
    "# This file is read by the frontend and updated by the Vite dev server.",
  ];

  Object.keys(DEFAULT_CONTROL_PANEL_SETTINGS).forEach((category) => {
    lines.push(`${category}:`);
    Object.entries(normalized[category]).forEach(([key, value]) => {
      lines.push(`  ${key}: ${formatScalar(value)}`);
    });
  });

  return `${lines.join("\n")}\n`;
}
