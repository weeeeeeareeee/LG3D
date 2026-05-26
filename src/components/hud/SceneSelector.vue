<script setup>
import { ref } from "vue";
import dashboardData from "./dashboardData.json";

const selectedScene = ref(dashboardData.scenes[0]?.id);
</script>

<template>
  <div class="scene-selector">
    <strong>场景</strong>
    <el-select
      v-model="selectedScene"
      class="scene-selector__select"
      popper-class="scene-selector__popper"
      :teleported="false"
    >
      <el-option
        v-for="scene in dashboardData.scenes"
        :key="scene.id"
        :label="scene.label"
        :value="scene.id"
      />
    </el-select>
  </div>
</template>

<style scoped>
.scene-selector {
  position: relative;
  z-index: 90;
  display: grid;
  grid-template-columns: 42px 1fr;
  gap: 12px;
  align-items: center;
  height: 56px;
  padding: 0 14px 0 20px;
  border: 1px solid rgb(91 168 255 / 32%);
  background:
    linear-gradient(135deg, rgb(35 92 121 / 34%), rgb(13 27 33 / 52%) 42%, rgb(8 34 24 / 34%)),
    rgb(4 16 22 / 30%);
  backdrop-filter: blur(5px);
  overflow: visible;
}

.scene-selector strong {
  color: #fff;
  font-size: 18px;
}

.scene-selector__select {
  --el-select-input-focus-border-color: rgb(72 171 255 / 72%);
  --el-fill-color-blank: rgb(0 0 0 / 24%);
  --el-border-color: transparent;
  --el-border-color-hover: rgb(72 171 255 / 52%);
  --el-text-color-regular: rgb(255 255 255 / 88%);
  --el-input-text-color: rgb(255 255 255 / 88%);
  --el-input-bg-color: transparent;
  --el-input-border-color: transparent;
  --el-input-hover-border-color: rgb(72 171 255 / 52%);
  --el-input-focus-border-color: rgb(72 171 255 / 72%);

  height: 38px;
  width: 100%;
}

.scene-selector__select :deep(.el-select__wrapper) {
  min-height: 38px;
  border-radius: 4px;
  background: rgb(0 0 0 / 24%);
  box-shadow: none;
}

.scene-selector__select :deep(.el-select__selected-item) {
  color: rgb(255 255 255 / 90%);
  font-size: 15px;
  font-weight: 700;
}

.scene-selector__select :deep(.el-icon) {
  color: rgb(255 255 255 / 78%);
}

.scene-selector__select :deep(.scene-selector__popper) {
  border: 1px solid rgb(91 168 255 / 36%);
  background: rgb(9 26 36 / 94%);
  box-shadow: 0 14px 28px rgb(0 0 0 / 28%);
}

.scene-selector__select :deep(.el-select-dropdown__item) {
  color: rgb(255 255 255 / 78%);
}

.scene-selector__select :deep(.el-select-dropdown__item.is-hovering),
.scene-selector__select :deep(.el-select-dropdown__item.is-selected) {
  color: #fff;
  background: rgb(48 122 178 / 42%);
}
</style>
