<script setup>
import { computed, ref } from "vue";
import HudIcon from "./HudIcon.vue";
import HudPanel from "./HudPanel.vue";
import { deviceActionIcons, deviceTypeIcons, hudIcons } from "./hudIcons";
import { devices } from "./hudState";

const filters = [
  { label: "全部", value: "all" },
  { label: "机器人", value: "robot" },
  { label: "机器狗", value: "dog" },
  { label: "无人机", value: "uav" },
  { label: "工作中", value: "run" },
  { label: "空闲中", value: "pause" },
];

const activeFilter = ref("all");
const visibleDevices = computed(() => {
  if (activeFilter.value === "all") return devices.value;
  return devices.value.filter((device) => (
    device.type === activeFilter.value || device.state === activeFilter.value
  ));
});

function toggleDevice(device) {
  device.state = device.state === "run" ? "pause" : "run";
}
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
          <HudIcon
            v-for="icon in deviceActionIcons"
            :key="icon.label"
            :src="icon.src"
            :label="icon.label"
          />
          <span class="device-item__spacer" />
          <el-button
            v-if="device.state === 'run'"
            class="play"
            circle
            aria-label="启动"
            @click="toggleDevice(device)"
          >
            <HudIcon
              :src="hudIcons.actionPause"
              label="暂停设备"
              :size="14"
            />
          </el-button>
          <el-button
            v-else
            class="pause"
            circle
            aria-label="暂停"
            @click="toggleDevice(device)"
          >
            <HudIcon
              :src="hudIcons.actionPlay"
              label="启动设备"
              :size="14"
            />
          </el-button>
          <el-button
            v-if="device.state === 'run'"
            class="power"
            circle
            aria-label="关机"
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
</style>
