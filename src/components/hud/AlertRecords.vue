<script setup>
import { computed, ref, watch } from "vue";
import dashboardData from "./dashboardData.json";
import HudIcon from "./HudIcon.vue";
import HudPanel from "./HudPanel.vue";
import { hudIcons } from "./hudIcons";

const tabs = ["全部", "待处置", "已处置"];
const activeTab = ref("全部");
const alerts = ref(dashboardData.alerts.map((alert) => ({ ...alert })));
const carouselIndex = ref(0);
let lastWheelTime = 0;

const visibleAlerts = computed(() => {
  if (activeTab.value === "全部") return alerts.value;
  return alerts.value.filter((alert) => alert.status === activeTab.value);
});

const layeredAlerts = computed(() => {
  const list = visibleAlerts.value;
  if (!list.length) return [];
  return list.map((alert, index) => ({
    alert,
    stackIndex: index,
    layer: Math.abs(index - carouselIndex.value),
    zIndex: index === carouselIndex.value
      ? list.length * 10
      : list.length * 10 - Math.abs(index - carouselIndex.value) * 2 - (index < carouselIndex.value ? 1 : 0),
  }));
});

function nextAlert() {
  if (visibleAlerts.value.length <= 1) return;
  carouselIndex.value = Math.min(carouselIndex.value + 1, visibleAlerts.value.length - 1);
}

function previousAlert() {
  if (visibleAlerts.value.length <= 1) return;
  carouselIndex.value = Math.max(carouselIndex.value - 1, 0);
}

function handleWheel(event) {
  const now = Date.now();
  if (now - lastWheelTime < 320 || Math.abs(event.deltaY) < 8) return;
  lastWheelTime = now;

  if (event.deltaY > 0) {
    nextAlert();
  } else {
    previousAlert();
  }
}

function resolveAlert(alert) {
  alert.status = "已处置";
  activeTab.value = "已处置";
}

watch(activeTab, () => {
  carouselIndex.value = 0;
});

watch(visibleAlerts, (list) => {
  if (carouselIndex.value >= list.length) {
    carouselIndex.value = 0;
  }
});
</script>

<template>
  <HudPanel title="告警记录">
    <div class="alert-tabs">
      <el-radio-group
        v-model="activeTab"
        size="small"
      >
        <el-radio-button
          v-for="tab in tabs"
          :key="tab"
          :value="tab"
        >
          {{ tab }}
        </el-radio-button>
      </el-radio-group>
    </div>
    <div
      class="alert-list"
      @wheel.prevent="handleWheel"
    >
      <article
        v-for="item in layeredAlerts"
        :key="item.alert.id"
        :class="['alert-card', { 'is-active': item.layer === 0 }]"
        :style="{
          '--alert-position': item.stackIndex,
          '--alert-layer': item.layer,
          '--alert-z': item.zIndex,
          '--alert-scale': Math.max(0.9, 1 - item.layer * 0.035),
          '--alert-opacity': Math.max(0.76, 1 - item.layer * 0.06),
        }"
      >
        <header>
          <strong>{{ item.alert.time }}</strong>
          <span>{{ item.alert.location }}</span>
        </header>
        <div class="alert-card__body">
          <div class="alert-card__name">
            <HudIcon
              :src="hudIcons[item.alert.icon]"
              :label="item.alert.title"
              :size="18"
            />
            <strong>{{ item.alert.title }}</strong>
          </div>
          <el-button
            type="primary"
            size="small"
            :disabled="item.alert.status === '已处置'"
            @click="resolveAlert(item.alert)"
          >
            {{ item.alert.status === "已处置" ? "已处置" : "立即处置" }}
          </el-button>
        </div>
      </article>
    </div>
  </HudPanel>
</template>

<style scoped>
.alert-tabs {
  height: 24px;
  margin-bottom: 10px;
}

.alert-tabs :deep(.el-radio-group) {
  --el-border-color: rgb(91 168 255 / 24%);
  --el-color-primary: #2e93ff;
  --el-fill-color-blank: transparent;
  --el-text-color-regular: rgb(255 255 255 / 66%);

  gap: 14px;
}

.alert-tabs :deep(.el-radio-button) {
  border: 0 !important;
  box-shadow: none !important;
}

.alert-tabs :deep(.el-radio-button__inner) {
  height: 24px;
  padding: 4px 0;
  border: 0 !important;
  border-radius: 0 !important;
  color: rgb(255 255 255 / 66%);
  background: transparent;
  box-shadow: none !important;
}

.alert-tabs :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  color: #fff;
  background: transparent;
  box-shadow: none !important;
  text-shadow: 0 0 8px rgb(87 224 255 / 48%);
}

.alert-list {
  position: relative;
  height: 282px;
  max-height: 282px;
  overflow: hidden;
  padding: 0 4px 0 0;
  cursor: ns-resize;
}

.alert-card {
  position: absolute;
  top: calc(var(--alert-position) * 38px);
  right: 4px;
  left: 0;
  z-index: var(--alert-z);
  display: grid;
  grid-template-rows: 34px 1fr;
  min-height: 112px;
  padding: 12px;
  border: 1px dashed rgb(185 203 255 / 44%);
  background:
    linear-gradient(135deg, rgb(43 83 128 / 58%), rgb(22 47 74 / 54%)),
    rgb(17 35 55 / 58%);
  box-shadow:
    0 calc(12px + var(--alert-layer) * 4px) 24px rgb(0 0 0 / 24%),
    inset 0 0 18px rgb(70 180 255 / 8%);
  opacity: var(--alert-opacity);
  pointer-events: none;
  transform: scale(var(--alert-scale));
  transform-origin: top center;
  transition: top 0.45s ease, opacity 0.45s ease, transform 0.45s ease;
}

.alert-card.is-active {
  pointer-events: auto;
}

.alert-card header {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  min-width: 0;
  color: rgb(255 255 255 / 82%);
  font-size: 14px;
}

.alert-card header strong {
  flex: 0 0 86px;
  line-height: 1.35;
}

.alert-card header span {
  overflow: hidden;
  min-width: 0;
  color: rgb(255 255 255 / 66%);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.alert-card__body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  margin-top: 8px;
}

.alert-card__name {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  color: #fff;
  font-size: 17px;
}

.alert-card :deep(.el-button) {
  --el-button-bg-color: #2e93ff;
  --el-button-border-color: #2e93ff;
  --el-button-hover-bg-color: #4aa7ff;
  --el-button-hover-border-color: #4aa7ff;
  --el-button-disabled-bg-color: rgb(116 144 166 / 58%);
  --el-button-disabled-border-color: transparent;

  min-width: 78px;
  height: 34px;
  border-radius: 4px;
  font-size: 15px;
  font-weight: 700;
}
</style>
