<script setup>
import HudIcon from "./HudIcon.vue";
import HudPanel from "./HudPanel.vue";
import dashboardData from "./dashboardData.json";
import { hudIcons } from "./hudIcons";

const logs = dashboardData.activityLogs;
</script>

<template>
  <HudPanel title="执行日志">
    <ul class="activity-log">
      <li
        v-for="log in logs"
        :key="log.id"
        :class="['activity-log__item', log.tone]"
      >
        <el-tag
          :class="['activity-log__status', log.tone]"
          size="small"
          effect="dark"
        >
          {{ log.status }}
        </el-tag>
        <span class="activity-log__text">{{ log.text }}</span>
        <HudIcon
          :src="hudIcons[log.icon]"
          :label="log.status"
        />
      </li>
    </ul>
  </HudPanel>
</template>

<style scoped>
.activity-log {
  display: grid;
  padding: 0;
  margin: 0;
  list-style: none;
}

.activity-log__item {
  display: grid;
  grid-template-columns: 54px 1fr 18px;
  gap: 4px;
  align-items: center;
  min-width: 0;
  min-height: 34px;
  border-bottom: 1px solid rgb(79 120 180 / 30%);
  color: rgb(255 255 255 / 78%);
  font-size: 14px;
  transition: border-color 0.16s ease, color 0.16s ease;
}

.activity-log__item:last-child {
  border-bottom-color: transparent;
}

.activity-log__item:hover {
  border-bottom-color: rgb(68 173 255 / 54%);
  color: rgb(255 255 255 / 92%);
}

.activity-log__status {
  --el-tag-border-color: transparent;
  --el-tag-bg-color: rgb(255 255 255 / 10%);

  justify-content: center;
  width: 50px;
  border-radius: 3px;
  font-weight: 700;
  white-space: nowrap;
}

.activity-log__status.done {
  --el-tag-bg-color: rgb(50 166 255 / 18%);

  color: #32a6ff;
}

.activity-log__status.warning {
  --el-tag-bg-color: rgb(245 177 24 / 18%);

  color: #f5b118;
}

.activity-log__text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.activity-log__item :deep(.hud-icon) {
  opacity: 0.72;
  filter: grayscale(0.4) brightness(0.9);
}

.activity-log__item.done:hover :deep(.hud-icon) {
  opacity: 1;
  filter:
    brightness(0) saturate(100%) invert(55%) sepia(99%) saturate(1973%) hue-rotate(181deg) brightness(103%) contrast(101%)
    drop-shadow(0 0 6px rgb(50 166 255 / 68%));
}

.activity-log__item.warning:hover :deep(.hud-icon) {
  opacity: 1;
  filter:
    brightness(0) saturate(100%) invert(60%) sepia(95%) saturate(1211%) hue-rotate(353deg) brightness(103%) contrast(102%)
    drop-shadow(0 0 6px rgb(245 177 24 / 72%));
}
</style>
