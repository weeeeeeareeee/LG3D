<script setup>
import { computed } from "vue";

const props = defineProps({
  value: {
    type: Number,
    required: true,
  },
  steps: {
    type: Number,
    default: 18,
  },
});

const normalizedValue = computed(() => Math.min(100, Math.max(0, props.value)));
const activeSteps = computed(() => Math.round((normalizedValue.value / 100) * props.steps));
</script>

<template>
  <div class="progress-dots">
    <el-progress
      :percentage="normalizedValue"
      :stroke-width="6"
      :show-text="false"
      :class="{ empty: activeSteps === 0 }"
    />
    <strong>{{ normalizedValue }}%</strong>
  </div>
</template>

<style scoped>
.progress-dots {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 38px;
  gap: 8px;
  align-items: center;
  width: 100%;
}

.progress-dots :deep(.el-progress-bar__outer) {
  background:
    radial-gradient(circle, rgb(255 255 255 / 28%) 0 2.5px, transparent 3px)
    0 50% / 14px 6px repeat-x;
}

.progress-dots :deep(.el-progress-bar__inner) {
  background:
    radial-gradient(circle, #fff 0 2.5px, transparent 3px)
    0 50% / 14px 6px repeat-x;
  box-shadow: 0 0 7px rgb(255 255 255 / 54%);
}

.progress-dots .empty :deep(.el-progress-bar__inner) {
  box-shadow: none;
}

.progress-dots strong {
  color: rgb(255 255 255 / 82%);
  font-size: 13px;
  text-align: right;
}
</style>
