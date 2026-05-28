<script setup>
import HudIcon from "./HudIcon.vue";
import HudPanel from "./HudPanel.vue";
import dashboardData from "./dashboardData.json";
import { deviceTypeIcons } from "./hudIcons";

const overview = dashboardData.deviceOverview;
</script>

<template>
  <HudPanel title="设备概览">
    <div class="device-overview">
      <div
        class="donut"
        :aria-label="`设备总数 ${overview.total}`"
      >
        <span class="donut__value">{{ overview.total }}</span>
        <span class="donut__label">设备总数</span>
      </div>
      <div class="device-types">
        <div
          v-for="device in overview.items"
          :key="device.name"
          class="device-type"
        >
          <span
            class="device-type__icon"
            :style="{ '--accent': device.color }"
          >
            <HudIcon
              :src="deviceTypeIcons[device.type]"
              :label="device.name"
              :size="14"
            />
          </span>
          <span class="device-type__name">{{ device.name }}</span>
          <strong>{{ device.count }}台</strong>
          <span>{{ device.percent }}%</span>
        </div>
      </div>
    </div>
  </HudPanel>
</template>

<style scoped>
.device-overview {
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: 10px;
  align-items: center;
}

.donut {
  position: relative;
  display: grid;
  place-items: center;
  width: 88px;
  height: 88px;
  border-radius: 50%;
  background: transparent;
  box-shadow: 0 0 18px rgb(65 185 255 / 22%);
}

.donut::before,
.donut::after {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  content: "";
  pointer-events: none;
}

.donut::before {
  background: conic-gradient(#2fe45f 0 48%, #ffa51a 48% 78%, #42a9ff 78% 100%);
  mask: radial-gradient(circle, transparent 0 62%, #000 63% 100%);
  -webkit-mask: radial-gradient(circle, transparent 0 62%, #000 63% 100%);
}

/* .donut::after {
  inset: 27px;
  border: 1px solid rgb(255 255 255 / 28%);
  box-shadow: 0 0 10px rgb(66 169 255 / 20%);
} */

.donut__value,
.donut__label {
  position: relative;
}

.donut__value {
  margin-top: 12px;
  color: #fff;
  font-size: 28px;
  font-weight: 800;
  line-height: 1;
}

.donut__label {
  margin-top: -18px;
  color: rgb(255 255 255 / 72%);
  font-size: 12px;
}

.device-types {
  display: grid;
  gap: 8px;
}

.device-type {
  display: grid;
  grid-template-columns: 24px 1fr 52px 46px;
  gap: 8px;
  align-items: center;
  height: 34px;
  padding: 0 10px 0 6px;
  color: rgb(255 255 255 / 78%);
  background: rgb(47 71 102 / 56%);
}

.device-type__icon {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  background: color-mix(in srgb, var(--accent), transparent 70%);
  border: 1px solid color-mix(in srgb, var(--accent), transparent 38%);
}

.device-type strong {
  color: #fff;
  font-size: 16px;
}

.device-type__name {
  white-space: nowrap;
}
</style>
