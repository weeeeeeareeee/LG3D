<script setup>
import { computed } from "vue";

const SCENE_OPTIONS = Object.freeze([
  { value: "outside", label: "外景" },
  { value: "inside", label: "监室" },
]);
const CASCADER_PROPS = Object.freeze({
  emitPath: false,
});

const props = defineProps({
  sceneMode: {
    type: String,
    default: "outside",
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["scene-change"]);

const selectedScene = computed(() => props.sceneMode);

function handleSceneChange(value) {
  const nextScene = Array.isArray(value) ? value.at(-1) : value;
  if (nextScene && nextScene !== props.sceneMode) {
    emit("scene-change", nextScene);
  }
}

</script>

<template>
  <div class="scene-selector">
    <strong>场景</strong>
    <el-cascader
      :model-value="selectedScene"
      class="scene-selector__select"
      popper-class="scene-selector__popper"
      :teleported="false"
      :disabled="props.disabled"
      :options="SCENE_OPTIONS"
      :props="CASCADER_PROPS"
      separator="/"
      placeholder="请选择场景"
      @change="handleSceneChange"
    />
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
  pointer-events: auto;
}

.scene-selector strong {
  color: #fff;
  font-size: 18px;
}

.scene-selector__select {
  --el-cascader-menu-selected-text-color: #fff;
  --el-fill-color-blank: rgb(9 50 68 / 66%);
  --el-border-color: transparent;
  --el-border-color-hover: rgb(72 171 255 / 52%);
  --el-text-color-regular: rgb(255 255 255 / 88%);
  --el-input-text-color: #eafdff;
  --el-input-bg-color: rgb(9 50 68 / 66%);
  --el-input-border-color: rgb(91 188 255 / 48%);
  --el-input-hover-border-color: rgb(72 171 255 / 52%);
  --el-input-focus-border-color: rgb(72 171 255 / 72%);

  height: 38px;
  width: 100%;
  pointer-events: auto;
}

.scene-selector__select :deep(.el-input) {
  height: 38px;
}

.scene-selector__select :deep(.el-input__wrapper) {
  min-height: 38px;
  padding: 0 12px 0 16px;
  border-radius: 0;
  border: 1px solid rgb(91 188 255 / 52%);
  background:
    linear-gradient(90deg, rgb(31 109 145 / 58%), rgb(8 42 58 / 78%)),
    rgb(8 47 65 / 76%);
  box-shadow:
    inset 0 0 18px rgb(82 190 255 / 18%),
    inset 0 1px 0 rgb(255 255 255 / 10%),
    0 0 0 1px rgb(0 0 0 / 18%);
  transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}

.scene-selector__select :deep(.el-input__wrapper.is-focus),
.scene-selector__select :deep(.el-input__wrapper:hover) {
  border-color: rgb(93 191 255 / 72%);
  background:
    linear-gradient(90deg, rgb(47 143 190 / 68%), rgb(10 55 78 / 82%)),
    rgb(9 58 82 / 84%);
  box-shadow:
    inset 0 0 22px rgb(82 190 255 / 24%),
    inset 0 1px 0 rgb(255 255 255 / 14%),
    0 0 16px rgb(47 164 255 / 20%);
}

.scene-selector__select :deep(.el-input__wrapper),
.scene-selector__select :deep(.el-cascader__label) {
  min-height: 38px;
  color: rgb(255 255 255 / 90%);
  font-size: 15px;
  font-weight: 700;
}

.scene-selector__select :deep(.el-input__inner) {
  color: #eafdff;
  background: transparent !important;
  font-weight: 700;
  text-shadow: 0 0 10px rgb(80 184 255 / 34%);
  -webkit-text-fill-color: #eafdff;
}

.scene-selector__select :deep(.el-input__inner::placeholder) {
  color: rgb(194 235 255 / 64%);
  -webkit-text-fill-color: rgb(194 235 255 / 64%);
}

.scene-selector__select :deep(.el-cascader__label) {
  color: #eafdff;
  text-shadow: 0 0 10px rgb(80 184 255 / 34%);
}

.scene-selector__select :deep(.el-icon) {
  color: rgb(174 231 255 / 92%);
}

:global(.scene-selector .el-input),
:global(.scene-selector .el-input__wrapper),
:global(.scene-selector .el-input__inner) {
  background-color: transparent !important;
}

:global(.scene-selector .el-input__wrapper) {
  /* border: 1px solid rgb(91 188 255 / 60%) !important; */
  background: rgba(0,0,0,0.3) !important;
  box-shadow:
    inset 0 0 18px rgb(82 190 255 / 20%),
    inset 0 1px 0 rgb(255 255 255 / 12%),
    0 0 0 1px rgb(0 0 0 / 20%) !important;
}

:global(.scene-selector .el-input__wrapper.is-focus),
:global(.scene-selector .el-input__wrapper:hover) {
  border-color: rgb(93 191 255 / 78%) !important;
  background:
    linear-gradient(90deg, rgb(47 143 190 / 74%), rgb(10 55 78 / 88%)),
    rgb(9 58 82 / 88%) !important;
}

:global(.scene-selector .el-input__inner) {
  color: #eafdff !important;
  -webkit-text-fill-color: #eafdff !important;
}

:global(.scene-selector .el-cascader__label) {
  color: #eafdff !important;
}

:global(.scene-selector__popper.el-popper) {
  border: 1px solid rgb(91 168 255 / 42%);
  border-radius: 0;
  background: rgb(7 24 34 / 96%);
  pointer-events: auto;
  box-shadow:
    0 14px 28px rgb(0 0 0 / 32%),
    inset 0 0 18px rgb(67 178 255 / 10%);
}

:global(.scene-selector__popper.el-popper *) {
  pointer-events: auto;
}

:global(.scene-selector__popper.el-popper .el-popper__arrow::before) {
  border: 1px solid rgb(91 168 255 / 36%);
  background: rgb(9 26 36 / 94%);
}

:global(.scene-selector__popper .el-cascader-panel) {
  border: 0;
  background: transparent;
}

:global(.scene-selector__popper .el-cascader-menu) {
  min-width: 180px;
  border-right: 1px solid rgb(91 168 255 / 18%);
  color: rgb(255 255 255 / 78%);
}

:global(.scene-selector__popper .el-cascader-menu:last-child) {
  border-right: 0;
}

:global(.scene-selector__popper .el-cascader-node) {
  height: 34px;
  padding: 0 14px;
  color: rgb(255 255 255 / 78%);
  font-size: 14px;
  font-weight: 700;
  transition: color 0.16s ease, background 0.16s ease;
}

:global(.scene-selector__popper .el-cascader-node:hover),
:global(.scene-selector__popper .el-cascader-node.is-hovering) {
  color: rgb(255 255 255 / 94%);
  background: rgb(47 137 199 / 28%);
}

:global(.scene-selector__popper .el-cascader-node.in-active-path),
:global(.scene-selector__popper .el-cascader-node.in-checked-path),
:global(.scene-selector__popper .el-cascader-node.is-active) {
  color: #fff;
  background:
    linear-gradient(90deg, rgb(52 150 221 / 58%), rgb(19 71 104 / 42%)),
    rgb(30 99 145 / 46%);
}

:global(.scene-selector__popper .el-cascader-node.in-active-path .el-cascader-node__label),
:global(.scene-selector__popper .el-cascader-node.in-checked-path .el-cascader-node__label),
:global(.scene-selector__popper .el-cascader-node.is-active .el-cascader-node__label) {
  text-shadow: 0 0 10px rgb(115 211 255 / 34%);
}

:global(.scene-selector__popper .el-cascader-node__postfix) {
  color: rgb(142 222 255 / 88%);
}

</style>
