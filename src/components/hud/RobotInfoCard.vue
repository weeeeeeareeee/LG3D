<script setup>
import { computed } from "vue";
import FocusFrame from "./FocusFrame.vue";
import HudIcon from "./HudIcon.vue";
import { deviceActionIcons, hudIcons } from "./hudIcons";
import {
  pauseDeviceAction,
  selectedDevice,
  selectedDeviceFocusFrame,
  selectedDeviceScreenPosition,
} from "./hudState";
import {
  resolveRobotCardFocusFrame,
  resolveRobotCardStyle,
} from "./robotCardPosition.js";

const marker = computed(() => (
  selectedDevice.value?.marker
    ? { ...selectedDevice.value, ...selectedDevice.value.marker }
    : null
));

const focusFrame = computed(() => resolveRobotCardFocusFrame(
  marker.value,
  selectedDeviceFocusFrame.value,
));

const markerStyle = computed(() => resolveRobotCardStyle(
  marker.value,
  selectedDeviceScreenPosition.value,
  selectedDeviceFocusFrame.value,
));
</script>

<template>
  <article
    v-if="marker"
    :key="marker.id"
    class="robot-card"
    :style="markerStyle"
  >
    <FocusFrame
      :x="focusFrame.x"
      :y="focusFrame.y"
      :w="focusFrame.w"
      :h="focusFrame.h"
    />
    <div class="robot-card__content">
      <h2><span />{{ marker.name }}</h2>
      <p>{{ marker.task }}</p>
      <div class="robot-card__progress">
        <span :style="{ width: `${marker.progress}%` }" />
      </div>
      <div class="robot-card__actions">
        <span
          v-for="action in deviceActionIcons"
          :key="action.label"
          class="robot-card__action-icon"
          :class="{ network: action.src === hudIcons.actionSignal }"
        >
          <HudIcon
            :src="action.src"
            :label="action.label"
          />
        </span>
        <button
          class="robot-card__pause"
          :class="{ 'is-paused': marker.actionPaused }"
          type="button"
          :aria-label="marker.actionPaused ? '恢复任务' : '暂停任务'"
          @click="pauseDeviceAction(marker.id)"
        >
          <HudIcon
            :src="marker.actionPaused ? hudIcons.actionPlay : hudIcons.actionPause"
            :label="marker.actionPaused ? '恢复任务' : '暂停任务'"
          />
        </button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.robot-card {
  width: 330px;
  height: 128px;
  pointer-events: none;
}

.robot-card__content {
  overflow: hidden;
  width: 250px;
  margin-left: 110px;
  border-radius: 3px;
  color: #fff;
  background: linear-gradient(105deg, rgb(18 25 31 / 74%), rgb(35 43 55 / 62%));
  box-shadow: 0 12px 26px rgb(0 0 0 / 35%), inset 0 0 18px rgb(87 184 255 / 10%);
}

.robot-card h2 {
  display: flex;
  gap: 9px;
  align-items: center;
  height: 33px;
  padding: 0 12px;
  margin: 0;
  color: #2fa7ff;
  background: rgb(0 0 0 / 36%);
  font-size: 16px;
}

.robot-card h2 span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 8px currentColor;
}

.robot-card p {
  padding: 10px 12px 0;
  margin: 0;
  color: rgb(255 255 255 / 88%);
  font-size: 14px;
}

.robot-card__progress {
  height: 4px;
  margin: 8px 12px 9px;
  background: rgb(255 255 255 / 14%);
}

.robot-card__progress span {
  display: block;
  width: 56%;
  height: 100%;
  background: #2f9dff;
  box-shadow: 0 0 8px #2f9dff;
}

.robot-card__actions {
  display: flex;
  gap: 13px;
  align-items: center;
  height: 35px;
  padding: 0 12px;
  background: linear-gradient(90deg, rgb(157 189 222 / 18%), rgb(33 48 66 / 26%));
}

.robot-card__actions :deep(.hud-icon) {
  opacity: 0.86;
}

.robot-card__action-icon {
  display: inline-grid;
  place-items: center;
}

.robot-card__action-icon.network :deep(.hud-icon) {
  opacity: 1;
  filter:
    brightness(0)
    saturate(100%)
    invert(71%)
    sepia(75%)
    saturate(560%)
    hue-rotate(73deg)
    brightness(96%)
    contrast(92%)
    drop-shadow(0 0 6px rgb(48 212 84 / 58%));
}

.robot-card__pause {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  margin-left: auto;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
  cursor: pointer;
  pointer-events: auto;
}

.robot-card__pause :deep(.hud-icon-wrap) {
  width: 16px;
  height: 16px;
}

.robot-card__pause :deep(.hud-icon) {
  opacity: 0.92;
}

.robot-card__pause.is-paused {
  background: rgb(47 157 255 / 14%);
  box-shadow: 0 0 10px rgb(47 157 255 / 28%);
}

.robot-card__pause.is-paused :deep(.hud-icon) {
  opacity: 1;
  filter: drop-shadow(0 0 7px rgb(72 190 255 / 76%));
}

</style>
