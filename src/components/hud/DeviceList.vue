<script setup>
import { computed, ref, watch } from "vue";
import HudIcon from "./HudIcon.vue";
import HudPanel from "./HudPanel.vue";
import { deviceActionIcons, deviceTypeIcons, hudIcons } from "./hudIcons";
import {
  clearSelectedDevice,
  onlineDevices,
  pauseDeviceAction,
  selectDevice,
  selectedDeviceId,
  shutdownDevice,
} from "./hudState";

const props = defineProps({
  sceneMode: {
    type: String,
    default: "outside",
  },
});

const filters = [
  { label: "全部", value: "all" },
  { label: "机器人", value: "robot" },
  { label: "机器狗", value: "dog" },
  { label: "无人机", value: "uav" },
];

const activeFilter = ref("all");
const sceneDevices = computed(() => (
  onlineDevices.value.filter((device) => (device.sceneMode ?? "outside") === props.sceneMode)
));
const visibleDevices = computed(() => {
  if (activeFilter.value === "all") return sceneDevices.value;
  return sceneDevices.value.filter((device) => device.type === activeFilter.value);
});

watch([sceneDevices, selectedDeviceId], () => {
  if (
    selectedDeviceId.value
    && !sceneDevices.value.some((device) => device.id === selectedDeviceId.value)
  ) {
    clearSelectedDevice();
  }
});

function handleSelect(device) {
  if (selectedDeviceId.value === device.id) {
    clearSelectedDevice();
    return;
  }
  selectDevice(device.id);
}

function handlePause(device) {
  pauseDeviceAction(device.id);
}

function handleShutdown(device) {
  shutdownDevice(device.id);
}

function handleIconClick() {}
</script>

<template>
  <HudPanel title="设备列表">
    <div class="device-tabs">
      <el-radio-group
        v-model="activeFilter"
        size="small"
      >
        <el-radio-button
          v-for="filter in filters"
          :key="filter.value"
          :value="filter.value"
        >
          {{ filter.label }}
        </el-radio-button>
      </el-radio-group>
    </div>
    <div class="device-list">
      <article
        v-for="device in visibleDevices"
        :key="device.id"
        class="device-item"
      >
        <div class="device-item__title">
          <span :class="['device-item__badge', device.type]">
            <HudIcon
              :src="deviceTypeIcons[device.type]"
              :label="device.name"
              :size="14"
            />
          </span>
          <strong>{{ device.name }}</strong>
          <span>{{ device.task }}</span>
        </div>
        <div class="device-item__actions">
          <template
            v-for="icon in deviceActionIcons"
            :key="icon.label"
          >
            <button
              v-if="icon.src === hudIcons.actionLocation"
              class="device-item__icon-button locate"
              :class="{ 'is-selected': selectedDeviceId === device.id }"
              type="button"
              :aria-label="selectedDeviceId === device.id ? '取消定位设备' : '定位设备'"
              @click.stop="handleSelect(device)"
            >
              <HudIcon
                :src="icon.src"
                :label="selectedDeviceId === device.id ? '取消定位设备' : icon.label"
              />
            </button>
            <button
              v-else
              class="device-item__icon-button"
              :class="{ network: icon.src === hudIcons.actionSignal }"
              type="button"
              :aria-label="icon.label"
              @click.stop="handleIconClick"
            >
              <HudIcon
                :src="icon.src"
                :label="icon.label"
              />
            </button>
          </template>
          <span class="device-item__spacer" />
          <el-button
            class="play"
            :class="{ 'is-paused': device.actionPaused }"
            circle
            :aria-label="device.actionPaused ? '恢复' : '暂停'"
            @click.stop="handlePause(device)"
          >
            <HudIcon
              :src="device.actionPaused ? hudIcons.actionPlay : hudIcons.actionPause"
              :label="device.actionPaused ? '恢复设备行动' : '暂停设备行动'"
              :size="14"
            />
          </el-button>
          <el-button
            class="power"
            circle
            aria-label="关机"
            @click.stop="handleShutdown(device)"
          >
            <HudIcon
              :src="hudIcons.actionPower"
              label="关机"
              :size="14"
            />
          </el-button>
        </div>
      </article>
    </div>
  </HudPanel>
</template>

<style scoped>
.device-tabs {
  margin: -2px 0 9px;
}

.device-tabs :deep(.el-radio-group) {
  --el-color-primary: #2e93ff;
  --el-fill-color-blank: transparent;
  --el-text-color-regular: rgb(255 255 255 / 52%);

  gap: 10px;
}

.device-tabs :deep(.el-radio-button) {
  border: 0 !important;
  box-shadow: none !important;
}

.device-tabs :deep(.el-radio-button__inner) {
  height: 22px;
  padding: 3px 0;
  border: 0 !important;
  border-radius: 0 !important;
  color: rgb(255 255 255 / 52%);
  background: transparent;
  box-shadow: none !important;
  font-size: 12px;
}

.device-tabs :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  color: #fff;
  background: transparent;
  box-shadow: none !important;
  text-shadow: 0 0 8px rgb(87 224 255 / 48%);
}

.device-list {
  display: grid;
  gap: 12px;
  max-height: min(44vh, 470px);
  overflow: hidden;
}

.device-item {
  display: grid;
  grid-template-rows: 30px 34px;
  overflow: hidden;
  border: 1px solid rgb(64 125 194 / 18%);
  border-radius: 6px;
  background: rgb(19 36 56 / 68%);
  box-shadow: inset 0 0 14px rgb(74 151 255 / 6%);
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.device-item__title,
.device-item__actions {
  display: flex;
  align-items: center;
  min-width: 0;
}

.device-item__title {
  gap: 12px;
  height: 30px;
  padding-right: 10px;
  background: rgb(46 63 86 / 82%);
}

.device-item__badge {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 30px;
  height: 30px;
}

.device-item__badge.robot {
  background: rgb(45 142 239 / 58%);
}

.device-item__badge.dog {
  background: rgb(28 170 64 / 58%);
}

.device-item__badge.uav {
  background: rgb(196 124 29 / 66%);
}

.device-item strong {
  color: #f6fbff;
  font-size: 18px;
  white-space: nowrap;
}

.device-item__title > span:last-child {
  overflow: hidden;
  color: rgb(255 255 255 / 62%);
  font-size: 14px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.device-item__actions {
  gap: 20px;
  height: 34px;
  padding: 0 10px 0 10px;
  background: rgb(20 35 54 / 88%);
}

.device-item__actions :deep(.hud-icon) {
  opacity: 0.84;
  filter: saturate(0.8);
}

.device-item__icon-button {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  color: inherit;
  background: transparent;
  cursor: pointer;
}

.device-item__icon-button.locate.is-selected {
  background: rgb(86 216 255 / 14%);
  box-shadow:
    0 0 0 1px rgb(86 216 255 / 36%),
    0 0 12px rgb(32 143 255 / 34%);
}

.device-item__icon-button.locate.is-selected :deep(.hud-icon) {
  opacity: 1;
  filter: drop-shadow(0 0 7px rgb(86 216 255 / 78%));
}

.device-item__icon-button.network :deep(.hud-icon) {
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

.device-item__spacer {
  flex: 1;
}

.device-item__actions :deep(.el-button) {
  --el-button-hover-bg-color: rgb(54 151 255 / 18%);
  --el-button-hover-border-color: rgb(54 151 255 / 28%);

  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 18px;
  height: 18px;
  min-height: 18px;
  margin-left: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.device-item__actions :deep(.el-button.is-paused) {
  --el-button-hover-bg-color: rgb(47 157 255 / 24%);
  --el-button-hover-border-color: rgb(47 157 255 / 42%);

  background: rgb(47 157 255 / 12%);
  box-shadow: 0 0 10px rgb(47 157 255 / 28%);
}

.device-item__actions :deep(.el-button.is-paused .hud-icon) {
  opacity: 1;
  filter: drop-shadow(0 0 7px rgb(72 190 255 / 76%));
}
</style>
