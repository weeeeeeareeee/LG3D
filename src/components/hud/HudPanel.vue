<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
  action: {
    type: String,
    default: "全部",
  },
});
</script>

<template>
  <el-card
    class="hud-panel"
    shadow="never"
  >
    <template #header>
      <header class="hud-panel__header">
        <h2>{{ title }}</h2>
        <el-button
          v-if="action"
          class="hud-panel__action"
          text
        >
          {{ action }}
          <span aria-hidden="true">›</span>
        </el-button>
      </header>
    </template>
    <div class="hud-panel__content">
      <slot />
    </div>
  </el-card>
</template>

<style scoped>
.hud-panel {
  --el-card-border-color: rgb(91 168 255 / 32%);
  --el-card-border-radius: 0;
  --el-card-padding: 14px;
  --el-card-bg-color: transparent;
  border: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background:
    linear-gradient(135deg, rgb(35 92 121 / 46%), rgb(13 27 33 / 52%) 42%, rgb(8 34 24 / 46%)),
    rgb(4 16 22 / 34%);
  box-shadow:
    inset 0 0 24px rgb(83 202 255 / 11%),
    0 0 34px 8px rgb(0 0 0 / 36%),
    0 0 92px 24px rgb(0 0 0 / 30%),
    0 24px 72px rgb(0 0 0 / 38%);
  backdrop-filter: blur(5px);
}

.hud-panel :deep(.el-card__header) {
  padding: 0;
  border-bottom: 0;
}

.hud-panel :deep(.el-card__body) {
  flex: 1;
  min-height: 0;
  padding: 14px;
  overflow: hidden;
}

.hud-panel__content {
  min-height: 0;
  height: 100%;
}

.hud-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  padding: 0 18px 0 22px;
  background: linear-gradient(360deg, rgb(152 200 255 / 20%) 0%, rgb(21 49 82 / 20%) 100%);
  border: 1px solid;
  border-image: linear-gradient(360deg, rgb(255 255 255 / 0%), rgb(68 93 139 / 100%)) 1;
}

.hud-panel__header h2 {
  margin: 0;
  color: #fff;
  font-size: 18px;
  font-weight: 800;
  line-height: 1;
  text-shadow: 0 0 10px rgb(87 224 255 / 44%);
}

.hud-panel__action {
  --el-button-hover-text-color: rgb(255 255 255 / 92%);
  --el-button-hover-bg-color: transparent;
  --el-button-hover-border-color: transparent;
  --el-button-bg-color: transparent;
  --el-button-border-color: transparent;
  --el-button-active-bg-color: transparent;
  --el-button-active-border-color: transparent;
  --el-button-active-text-color: rgb(255 255 255 / 92%);

  display: inline-flex;
  gap: 5px;
  align-items: center;
  justify-content: center;
  height: 24px;
  min-height: 24px;
  padding: 0;
  color: rgb(255 255 255 / 82%);
  font-size: 13px;
  line-height: 24px;
}

.hud-panel__action:hover,
.hud-panel__action:focus,
.hud-panel__action:active {
  border-color: transparent !important;
  background: transparent !important;
  box-shadow: none !important;
}

.hud-panel__action span {
  display: inline-flex;
  align-items: center;
  height: 24px;
  font-size: 20px;
  line-height: 1;
  transform: translateY(-1px);
}

</style>
