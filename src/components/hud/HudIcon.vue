<script setup>
defineProps({
  src: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    default: "",
  },
  size: {
    type: [Number, String],
    default: 16,
  },
});
</script>

<template>
  <el-tooltip
    :content="label"
    :disabled="!label"
    placement="top"
    popper-class="hud-icon-popper"
  >
    <span
      class="hud-icon-wrap"
      :style="{ '--icon-size': `${size}px` }"
    >
      <img
        class="hud-icon"
        :src="src"
        :alt="label"
      >
    </span>
  </el-tooltip>
</template>

<style scoped>
.hud-icon-wrap {
  position: relative;
  display: inline-grid;
  flex: 0 0 auto;
  place-items: center;
  width: var(--icon-size);
  height: var(--icon-size);
  cursor: pointer;
}

.hud-icon {
  width: var(--icon-size);
  max-width: var(--icon-size);
  height: var(--icon-size);
  max-height: var(--icon-size);
  object-fit: contain;
  transition: opacity 0.16s ease, transform 0.16s ease, filter 0.16s ease;
}

.hud-icon-wrap:hover .hud-icon {
  opacity: 1;
  filter: drop-shadow(0 0 6px rgb(67 180 255 / 70%));
  transform: translateY(-1px);
}

</style>
