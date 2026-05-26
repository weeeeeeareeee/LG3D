<script setup>
import { computed } from "vue";
import FocusFrame from "./FocusFrame.vue";
import HudIcon from "./HudIcon.vue";
import { deviceActionIcons, hudIcons } from "./hudIcons";
import { devices } from "./hudState";

const markers = computed(() => devices.value
  .filter((device) => device.state === "run" && device.marker)
  .map((device) => ({
    ...device,
    ...device.marker,
  })));

function pauseDevice(marker) {
  const device = devices.value.find((item) => item.id === marker.id);
  if (device) {
    device.state = "pause";
  }
}
</script>

<template>
  <article
    v-for="marker in markers"
    :key="marker.id"
    class="robot-card"
    :style="{
      '--marker-top': `${marker.position.top}%`,
      '--marker-left': `${marker.position.left}%`,
    }"
  >
    <FocusFrame
      :x="marker.focus.x"
      :y="marker.focus.y"
      :w="marker.focus.w"
      :h="marker.focus.h"
      :connector="marker.focus.connector"
    />
    <div class="robot-card__content">
      <h2><span />{{ marker.name }}</h2>
      <p>{{ marker.task }}</p>
      <div class="robot-card__progress">
        <span :style="{ width: `${marker.progress}%` }" />
      </div>
      <div class="robot-card__actions">
        <HudIcon
          v-for="action in deviceActionIcons"
          :key="action.label"
          :src="action.src"
          :label="action.label"
        />
        <button
          class="robot-card__pause"
          type="button"
          aria-label="暂停任务"
          @click="pauseDevice(marker)"
        >
          <HudIcon
            :src="hudIcons.actionPause"
            label="暂停任务"
          />
        </button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.robot-card {
  position: absolute;
  top: var(--marker-top);
  left: var(--marker-left);
  width: 330px;
  height: 128px;
  transform: translate(-50%, -50%);
  pointer-events: auto;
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
}

.robot-card__pause :deep(.hud-icon-wrap) {
  width: 16px;
  height: 16px;
}

.robot-card__pause :deep(.hud-icon) {
  opacity: 0.92;
}

</style>
