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
  gap: 11px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.activity-log li {
  display: grid;
  grid-template-columns: 54px 1fr 18px;
  gap: 4px;
  align-items: center;
  min-width: 0;
  color: rgb(255 255 255 / 78%);
  font-size: 14px;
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

</style>
