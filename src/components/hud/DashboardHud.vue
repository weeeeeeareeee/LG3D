<script setup>
import ActivityLog from "./ActivityLog.vue";
import AlertRecords from "./AlertRecords.vue";
import DeviceList from "./DeviceList.vue";
import DeviceOverview from "./DeviceOverview.vue";
import RobotInfoCard from "./RobotInfoCard.vue";
import SceneSelector from "./SceneSelector.vue";
import TaskList from "./TaskList.vue";
import TaskOverview from "./TaskOverview.vue";
import TopTitle from "./TopTitle.vue";
</script>

<template>
  <div class="dashboard-hud">
    <TopTitle />

    <aside class="dashboard-hud__left">
      <DeviceOverview />
      <TaskOverview />
      <ActivityLog />
      <AlertRecords />
    </aside>

    <main class="dashboard-hud__center">
      <RobotInfoCard />
    </main>

    <aside class="dashboard-hud__right">
      <SceneSelector />
      <TaskList />
      <DeviceList />
    </aside>
  </div>
</template>

<style scoped>
.dashboard-hud {
  position: absolute;
  inset: 0;
  z-index: 20;
  overflow: hidden;
  pointer-events: none;
  color: #fff;
  font-family:
    "PingFang SC",
    "Microsoft YaHei",
    Arial,
    sans-serif;
}

.dashboard-hud :deep(button),
.dashboard-hud :deep(input),
.dashboard-hud :deep(a),
.dashboard-hud :deep(.robot-card) {
  pointer-events: auto;
}

.dashboard-hud__left,
.dashboard-hud__right {
  position: absolute;
  top: 56px;
  bottom: 12px;
  display: grid;
  gap: 12px;
  width: min(21vw, 390px);
  min-width: 330px;
  pointer-events: auto;
}

.dashboard-hud__left {
  left: 10px;
  grid-template-rows: auto auto auto 1fr;
}

.dashboard-hud__right {
  right: 10px;
  grid-template-rows: 56px auto 1fr;
}

.dashboard-hud__center {
  position: absolute;
  inset: 73px min(22vw, 410px) 0 min(22vw, 410px);
  pointer-events: none;
}

@media (max-width: 1180px) {
  .dashboard-hud__left,
  .dashboard-hud__right {
    width: 300px;
    min-width: 300px;
  }

  .dashboard-hud__center {
    right: 312px;
    left: 312px;
  }
}

@media (max-height: 760px) {
  .dashboard-hud__left {
    grid-template-rows: auto auto auto;
  }

  .dashboard-hud__left :deep(.hud-panel:last-child) {
    display: none;
  }

  .dashboard-hud__right :deep(.device-list) {
    max-height: 32vh;
  }
}
</style>
