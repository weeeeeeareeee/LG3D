<script setup>
import { computed } from "vue";
import dashboardData from "./dashboardData.json";
import HudPanel from "./HudPanel.vue";
import ProgressDots from "./ProgressDots.vue";

const tasks = dashboardData.taskList;
const summary = computed(() => ({
  doing: tasks.filter((task) => task.status === "执行中").length,
  waiting: tasks.filter((task) => task.status === "待执行").length,
  done: tasks.filter((task) => task.status === "已完成").length,
}));
</script>

<template>
  <HudPanel
    title="任务列表"
    action=""
  >
    <template #default>
      <div class="task-summary">
        <span>执行中: <strong class="doing">{{ summary.doing }}</strong></span>
        <span>待执行: <strong>{{ summary.waiting }}</strong></span>
        <span>已完成: <strong>{{ summary.done }}</strong></span>
      </div>
      <ul class="task-list">
        <li
          v-for="(task, index) in tasks"
          :key="task.id || index"
        >
          <div class="task-line">
            <el-tag
              :class="['task-status', task.tone]"
              size="small"
              effect="dark"
            >
              {{ task.status }}
            </el-tag>
            <span class="task-name">{{ task.name }}</span>
          </div>
          <ProgressDots :value="task.progress" />
        </li>
      </ul>
    </template>
  </HudPanel>
</template>

<style scoped>
:deep(.hud-panel__header) {
  padding-right: 14px;
}

.task-summary {
  position: absolute;
  top: 17px;
  right: 16px;
  display: flex;
  gap: 7px;
  color: rgb(255 255 255 / 58%);
  font-size: 17px;
}

.task-summary strong {
  color: #fff;
  font-size: 17px;
}

.task-summary span:nth-child(2),
.task-summary span:nth-child(2) strong {
  font-size: 15px;
}

.task-summary .doing {
  color: #23df54;
}

.task-list {
  display: grid;
  gap: 11px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.task-list li {
  display: grid;
  gap: 7px;
}

.task-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.task-status {
  --el-tag-border-color: transparent;
  --el-tag-bg-color: transparent;

  display: inline-flex;
  gap: 7px;
  align-items: center;
  min-width: 66px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
}

.task-status::before {
  content: "";
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 4px color-mix(in srgb, currentColor 20%, transparent), 0 0 12px currentColor;
}

.task-status.doing {
  color: #20da55;
}

.task-status.done {
  color: #35a5ff;
}

.task-status.waiting {
  color: #e9eff6;
}

.task-name {
  overflow: hidden;
  max-width: 190px;
  color: rgb(255 255 255 / 75%);
  font-size: 13px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

</style>
