<script setup>
defineProps({
  x: {
    type: Number,
    default: 0,
  },
  y: {
    type: Number,
    default: 0,
  },
  w: {
    type: Number,
    default: 72,
  },
  h: {
    type: Number,
    default: 48,
  },
});
</script>

<template>
  <div
    class="focus-frame"
    :style="{
      '--frame-x': `${x}px`,
      '--frame-y': `${y}px`,
      '--frame-w': `${w}px`,
      '--frame-h': `${h}px`,
    }"
  >
    <span class="focus-frame__corner top-left" />
    <span class="focus-frame__corner top-right" />
    <span class="focus-frame__corner bottom-left" />
    <span class="focus-frame__corner bottom-right" />
  </div>
</template>

<style scoped>
.focus-frame {
  position: absolute;
  top: var(--frame-y);
  left: var(--frame-x);
  width: var(--frame-w);
  height: var(--frame-h);
  pointer-events: none;
}

.focus-frame__corner {
  position: absolute;
  width: 14px;
  height: 14px;
  border-color: #8fc8ff;
  border-style: solid;
  filter: drop-shadow(0 0 6px rgb(76 187 255 / 72%));
}

.focus-frame__corner.top-left {
  top: 0;
  left: 0;
  border-width: 2px 0 0 2px;
}

.focus-frame__corner.top-right {
  top: 0;
  right: 0;
  border-width: 2px 2px 0 0;
}

.focus-frame__corner.bottom-left {
  bottom: 0;
  left: 0;
  border-width: 0 0 2px 2px;
}

.focus-frame__corner.bottom-right {
  right: 0;
  bottom: 0;
  border-width: 0 2px 2px 0;
}

</style>
