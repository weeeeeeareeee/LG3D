<script setup>
import HudPanel from "./HudPanel.vue";
import dashboardData from "./dashboardData.json";

const rows = dashboardData.taskOverview;
</script>

<template>
  <HudPanel title="任务概览">
    <div class="task-overview">
      <div class="legend">
        <span><i class="done doneDot" />已完成</span>
        <span><i class="doing doingDot" />执行中</span>
        <span><i class="waiting" />待执行</span>
      </div>
      <div
        v-for="row in rows"
        :key="row.label"
        class="task-row"
      >
        <span class="task-row__label">{{ row.label }}</span>
        <div class="task-row__bar">
          <span
            class="done"
            :style="{ flex: row.done }"
          >{{ row.done }}</span>
          <span
            class="doing"
            :style="{ flex: row.doing }"
          >{{ row.doing }}</span>
          <span
            class="waiting"
            :style="{ flex: row.waiting }"
          >{{ row.waiting }}</span>
        </div>
      </div>
    </div>
  </HudPanel>
</template>

<style scoped>
.task-overview {
  display: grid;
  gap: 13px;
}

.legend {
  display: flex;
  justify-content: space-between;
  width: 100%;
  padding: 0 6px;
  color: rgb(255 255 255 / 66%);
  font-size: 14px;
  padding-left: 52px;
}

.legend span {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  color: inherit;
}

.legend i {
  width: 9px;
  height: 9px;
  border-radius: 2px;
}

.legend span:nth-child(1) {
  color: #39a5ff;
}

.legend span:nth-child(2) {
  color: #23df54;
}

.legend span:nth-child(3) {
  color: #a9b1bc;
}

.task-row {
  display: grid;
  grid-template-columns: 42px 1fr;
  gap: 10px;
  align-items: center;
}

.task-row__label {
  color: rgb(255 255 255 / 82%);
  font-size: 15px;
}

.task-row__bar {
  display: flex;
  overflow: hidden;
  height: 28px;
  border-radius: 4px;
  background: rgb(45 61 83 / 78%);
}

.task-row__bar span {
  display: grid;
  min-width: 28px;
  place-items: center;
  /* color: #d8e9ff; */
  font-size: 15px;
  font-weight: 700;
}

.done {
  color: #39a5ff;
  background: rgb(55 100 158 / 72%);
}

.doing {
  color: #23df54;
  background: rgb(27 92 46 / 78%);
}

.waiting {
  color: #a9b1bc;
  background: rgb(63 76 96 / 76%);
}

.doneDot {
  background: #39a5ff;
}

.doingDot {
  background: #23df54;
}
</style>
