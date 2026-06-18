<script setup>
import { computed } from "vue";
import ActivityLog from "./ActivityLog.vue";
import AlertRecords from "./AlertRecords.vue";
import DeviceList from "./DeviceList.vue";
import DeviceOverview from "./DeviceOverview.vue";
import RobotInfoCard from "./RobotInfoCard.vue";
import SceneSelector from "./SceneSelector.vue";
import TaskList from "./TaskList.vue";
import TaskOverview from "./TaskOverview.vue";
import TopTitle from "./TopTitle.vue";

const props = defineProps({
  showBusinessPanels: {
    type: Boolean,
    default: false,
  },
  showDeviceHud: {
    type: Boolean,
    default: true,
  },
  sceneMode: {
    type: String,
    default: "outside",
  },
  sceneTransitioning: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["scene-change", "device-locate"]);

const centerInsetStyle = computed(() => ({
  left: props.showBusinessPanels ? "var(--dashboard-center-inset, min(22vw, 410px))" : "16px",
  right: props.showBusinessPanels ? "var(--dashboard-center-inset, min(22vw, 410px))" : "16px",
}));
</script>

<template>
  <div class="dashboard-hud">
    <div class="dashboard-hud__top">
      <TopTitle />
    </div>

    <div
      v-show="props.showBusinessPanels"
      class="dashboard-hud__side dashboard-hud__side--left"
    >
      <aside class="dashboard-hud__left">
        <DeviceOverview />
        <TaskOverview />
        <ActivityLog />
        <AlertRecords />
      </aside>
    </div>

    <main
      class="dashboard-hud__center"
      :style="centerInsetStyle"
    >
      <RobotInfoCard v-if="props.showDeviceHud" />
    </main>

    <div
      v-show="props.showBusinessPanels"
      class="dashboard-hud__side dashboard-hud__side--right"
    >
      <aside class="dashboard-hud__right">
        <SceneSelector
          :scene-mode="props.sceneMode"
          :disabled="props.sceneTransitioning"
          @scene-change="emit('scene-change', $event)"
        />
        <TaskList />
        <DeviceList @device-locate="emit('device-locate', $event)" />
      </aside>
    </div>
  </div>
</template>

<style scoped>
.dashboard-hud {
  --hud-top-height: var(--dashboard-title-height, 73px);
  --hud-side-width: var(--dashboard-side-width, max(330px, min(21vw, 390px)));
  --hud-panel-gap: var(--dashboard-panel-gap, 12px);
  --hud-side-top: var(--hud-top-height);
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
.dashboard-hud :deep(.hud-panel) {
  pointer-events: auto;
}

.dashboard-hud__top,
.dashboard-hud__side {
  position: absolute;
  box-sizing: border-box;
  overflow: visible;
  pointer-events: none;
}

.dashboard-hud__top {
  top: 0;
  left: 0;
  right: 0;
  height: var(--hud-top-height);
  isolation: isolate;
  z-index: 2;
}

.dashboard-hud__side {
  top: var(--hud-side-top);
  bottom: 0;
  width: var(--hud-side-width);
  padding: 0 10px;
  isolation: isolate;
  z-index: 2;
}

.dashboard-hud__side--left {
  left: 0;
}

.dashboard-hud__side--right {
  right: 0;
}

.dashboard-hud__left {
  display: grid;
  gap: var(--hud-panel-gap);
  height: 100%;
  grid-template-rows: auto auto auto 1fr;
  pointer-events: none;
}

.dashboard-hud__right {
  display: grid;
  gap: var(--hud-panel-gap);
  height: 100%;
  grid-template-rows: 56px auto 1fr;
  pointer-events: none;
}

.dashboard-hud__center {
  position: absolute;
  inset:
    var(--hud-top-height)
    var(--dashboard-center-inset, min(22vw, 410px))
    0
    var(--dashboard-center-inset, min(22vw, 410px));
  overflow: hidden;
  pointer-events: none;
  isolation: isolate;
}

.dashboard-hud__center :deep(.robot-card) {
  position: absolute;
  z-index: 1;
}

@media (max-width: 1180px) {
  .dashboard-hud {
    --hud-side-width: 300px;
  }

  .dashboard-hud__side--left,
  .dashboard-hud__side--right {
    width: 300px;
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
