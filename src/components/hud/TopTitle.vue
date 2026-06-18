<template>
  <header
    class="platform-title"
    aria-label="AI设备集群巡防平台"
  >
    <h1>AI设备集群巡防平台</h1>
  </header>
</template>

<style scoped>
.platform-title {
  --platform-title-height: var(--dashboard-title-height, 73px);
  --platform-title-width: var(--dashboard-title-width, 1600px);
  position: absolute;
  top: 0;
  left: 50%;
  width: min(100vw, var(--platform-title-width));
  height: var(--platform-title-height);
  transform: translateX(-50%);
  isolation: isolate;
  pointer-events: none;
}

.platform-title::before {
  position: absolute;
  inset: 0;
  z-index: 0;
  background-image: url("/lanhu/header-frame.png");
  background-repeat: no-repeat;
  background-position: top center;
  background-size: 100% var(--platform-title-height);
  content: "";
  filter:
    drop-shadow(0 0 42px rgb(0 0 0 / 86%))
    drop-shadow(0 24px 86px rgb(0 0 0 / 76%))
    drop-shadow(0 56px 168px rgb(0 0 0 / 62%));
  pointer-events: none;
}

.platform-title h1 {
  position: relative;
  z-index: 1;
  margin: max(14px, calc(var(--platform-title-height) * 0.19)) 0 0;
  color: transparent;
  background: linear-gradient(180deg, #ffffff 12%, #6bf9ff 52%, #2dd9ff 100%);
  background-clip: text;
  -webkit-text-fill-color: transparent;
  font-size: var(--dashboard-title-font-size, clamp(21px, 1.95vw, 32px));
  font-weight: 900;
  letter-spacing: 0.28em;
  line-height: 1;
  text-align: center;
  text-shadow: 0 0 14px rgb(42 244 255 / 42%);
}
</style>
