import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_CONTROL_PANEL_SETTINGS,
  mergeControlPanelSettings,
  parseControlPanelSettingsYaml,
  stringifyControlPanelSettingsYaml,
} from "./controlPanelSettings.js";

test("parseControlPanelSettingsYaml reads nested category values", () => {
  const settings = parseControlPanelSettingsYaml(`
camera:
  position: [-12, 8, 44]
  fov: 60
device:
  robotScaleMultiplier: 1.5
material:
  wallColor: "#112233"
transition:
  mode: "scan"
outline:
  edgeGlow: 3.2
`);

  assert.deepEqual(settings.camera.position, [-12, 8, 44]);
  assert.equal(settings.camera.fov, 60);
  assert.equal(settings.camera.near, DEFAULT_CONTROL_PANEL_SETTINGS.camera.near);
  assert.equal(settings.device.robotScaleMultiplier, 1.5);
  assert.equal(settings.material.wallColor, "#112233");
  assert.equal(settings.transition.mode, "scan");
  assert.equal(settings.outline.edgeGlow, 3.2);
});

test("stringifyControlPanelSettingsYaml keeps colors quoted and round-trippable", () => {
  const source = mergeControlPanelSettings(DEFAULT_CONTROL_PANEL_SETTINGS, {
    material: {
      scanColor: "#abcdef",
      exposure: 1.25,
    },
  });

  const yaml = stringifyControlPanelSettingsYaml(source);
  const parsed = parseControlPanelSettingsYaml(yaml);

  assert.match(yaml, /scanColor: "#abcdef"/);
  assert.equal(parsed.material.scanColor, "#abcdef");
  assert.equal(parsed.material.exposure, 1.25);
});

test("mergeControlPanelSettings ignores unknown values and coerces numeric arrays", () => {
  const settings = mergeControlPanelSettings(DEFAULT_CONTROL_PANEL_SETTINGS, {
    camera: {
      position: ["0", "2", "3"],
      unknown: 10,
    },
    missing: {
      value: true,
    },
  });

  assert.deepEqual(settings.camera.position, [0, 2, 3]);
  assert.equal(Object.hasOwn(settings.camera, "unknown"), false);
  assert.equal(Object.hasOwn(settings, "missing"), false);
});
