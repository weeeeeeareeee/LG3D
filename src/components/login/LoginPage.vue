<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

const props = defineProps({
  initialAccount: {
    type: String,
    default: "",
  },
  errorMessage: {
    type: String,
    default: "",
  },
});

const emit = defineEmits(["submit"]);

const account = ref(props.initialAccount);
const password = ref("");
const rememberAccount = ref(Boolean(props.initialAccount));
const showPassword = ref(false);
const titleBlockRef = ref(null);
const titleHeadingRef = ref(null);
const titleSubheadingRef = ref(null);
const headingFontSize = ref(23);
const subheadingFontSize = ref(12);

let titleResizeObserver;

const submitDisabled = computed(
  () => !account.value.trim() || !password.value.trim(),
);

watch(
  () => props.initialAccount,
  (value) => {
    account.value = value;
    rememberAccount.value = Boolean(value);
  },
);

function handleSubmit() {
  emit("submit", {
    account: account.value,
    password: password.value,
    rememberAccount: rememberAccount.value,
  });
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function fitTextToSingleLine(element, minSize, maxSize) {
  const availableWidth = element?.parentElement?.clientWidth ?? 0;
  if (!element || !availableWidth) {
    return maxSize;
  }

  let low = minSize;
  let high = maxSize;
  let best = minSize;

  while (high - low > 0.2) {
    const mid = (low + high) / 2;
    element.style.fontSize = `${mid}px`;

    if (element.scrollWidth <= availableWidth) {
      best = mid;
      low = mid;
    } else {
      high = mid;
    }
  }

  return clamp(Number(best.toFixed(2)), minSize, maxSize);
}

function syncTitleFontSizes() {
  const titleBlock = titleBlockRef.value;
  const heading = titleHeadingRef.value;
  const subheading = titleSubheadingRef.value;
  if (!titleBlock || !heading || !subheading) {
    return;
  }

  headingFontSize.value = fitTextToSingleLine(heading, 14, 40);
  subheadingFontSize.value = fitTextToSingleLine(subheading, 9, 16);
}

onMounted(async () => {
  await nextTick();
  syncTitleFontSizes();

  titleResizeObserver = new ResizeObserver(() => {
    syncTitleFontSizes();
  });
  titleResizeObserver.observe(titleBlockRef.value);
});

onBeforeUnmount(() => {
  titleResizeObserver?.disconnect();
});
</script>

<template>
  <section class="login-screen">
    <div class="login-screen__light" />
    <header class="login-screen__header">
      <div class="login-screen__header-frame">
        <h1>智能巡防设备集群管理平台</h1>
      </div>
    </header>

    <div class="login-screen__content">
      <div class="login-showcase">
        <img
          class="login-showcase__image"
          src="/login/login-left.png"
          alt="智能巡防设备展示图"
        >
      </div>

      <div class="login-panel">
        <div class="login-panel__brand">
          <img
            src="/login/logo.png"
            alt="Logo"
          >
          <span>欢迎登录</span>
        </div>

        <div
          ref="titleBlockRef"
          class="login-panel__title"
        >
          <h2
            ref="titleHeadingRef"
            :style="{ fontSize: `${headingFontSize}px` }"
          >
            智能巡防设备集群管理平台
          </h2>
          <p
            ref="titleSubheadingRef"
            :style="{ fontSize: `${subheadingFontSize}px` }"
          >
            Intelligent Patrol Equipment Cluster Management
          </p>
        </div>

        <form
          class="login-form"
          @submit.prevent="handleSubmit"
        >
          <label class="login-field">
            <span class="sr-only">账号</span>
            <input
              v-model="account"
              type="text"
              name="account"
              autocomplete="username"
              placeholder="请输入账号"
            >
          </label>

          <label class="login-field login-field--password">
            <span class="sr-only">密码</span>
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              name="password"
              autocomplete="current-password"
              placeholder="请输入密码"
            >
            <button
              type="button"
              class="login-field__toggle"
              :aria-label="showPassword ? '隐藏密码' : '显示密码'"
              @click="showPassword = !showPassword"
            >
              <img
                src="/login/show.png"
                alt=""
              >
            </button>
          </label>

          <p
            v-if="errorMessage"
            class="login-form__error"
            role="alert"
          >
            {{ errorMessage }}
          </p>

          <button
            class="login-form__submit"
            type="submit"
            :disabled="submitDisabled"
          >
            登录
          </button>

          <div class="login-form__footer">
            <label class="login-form__remember">
              <input
                v-model="rememberAccount"
                type="checkbox"
              >
              <span>记住账号</span>
            </label>

            <button
              type="button"
              class="login-form__link"
            >
              忘记密码
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
.login-screen {
  position: relative;
  display: flex;
  min-height: 100vh;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 120px 24px 48px;
  background:
    radial-gradient(circle at 50% 20%, rgb(25 112 255 / 14%), transparent 28%),
    radial-gradient(circle at 50% 62%, rgb(16 58 120 / 30%), transparent 34%),
    #030816 url("/login/background.png") center / cover no-repeat;
}

.login-screen__light {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 50% 46%, rgb(45 123 255 / 18%), transparent 20%),
    url("/login/background-light.png") center / cover no-repeat;
  mix-blend-mode: screen;
  opacity: 0.85;
}

.login-screen__header {
  position: absolute;
  top: 0;
  left: 50%;
  z-index: 2;
  width: 100%;
  transform: translateX(-50%);
}

.login-screen__header-frame {
  display: flex;
  height: 98px;
  align-items: flex-start;
  justify-content: center;
  padding: 20px 132px 0;
  background: url("/login/topFrame%203.png") center top / 100% 100% no-repeat;
}

.login-screen__header-frame h1 {
  max-width: 100%;
  color: transparent;
  background: linear-gradient(180deg, #ffffff 0%, #87f4ff 45%, #43d8ff 100%);
  background-clip: text;
  -webkit-text-fill-color: transparent;
  font-size: clamp(22px, 1.7vw, 34px);
  font-weight: 800;
  letter-spacing: 0.08em;
  line-height: 1.08;
  text-align: center;
  text-shadow: 0 0 24px rgb(67 216 255 / 40%);
  white-space: nowrap;
}

.login-screen__content {
  position: relative;
  z-index: 1;
  display: grid;
  width: min(1180px, 100%);
  min-height: min(52vh, 540px);
  grid-template-columns: minmax(0, 1.45fr) minmax(380px, 0.95fr);
  border: 1px solid rgb(88 140 255 / 24%);
  border-radius: 22px;
  background: linear-gradient(180deg, rgb(9 23 48 / 85%), rgb(5 16 36 / 72%));
  box-shadow:
    0 24px 80px rgb(0 0 0 / 45%),
    inset 0 0 0 1px rgb(88 140 255 / 18%),
    0 0 40px rgb(38 112 255 / 18%);
  backdrop-filter: blur(18px);
}

.login-showcase {
  position: relative;
  overflow: hidden;
  border-radius: 22px 0 0 22px;
  background:
    linear-gradient(180deg, rgb(9 23 48 / 30%), rgb(9 23 48 / 66%)),
    linear-gradient(135deg, rgb(14 57 126 / 70%), rgb(7 16 34 / 36%));
}

.login-showcase::after {
  position: absolute;
  inset: auto 7% 9% auto;
  width: 180px;
  height: 180px;
  border-radius: 50%;
  background: radial-gradient(circle, rgb(70 196 255 / 26%), transparent 70%);
  content: "";
  filter: blur(10px);
}

.login-showcase__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  opacity: 0.95;
}

.login-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 24px;
  padding: 24px 42px 28px;
  border: 1.5px solid transparent;
  border-radius: 0 22px 22px 0;
  background:
    radial-gradient(circle at 12% 20%, rgb(60 175 255 / 15%), transparent 28%) padding-box,
    linear-gradient(180deg, rgb(9 20 44 / 72%), rgb(6 15 34 / 86%)) padding-box,
    linear-gradient(319deg, rgb(65 109 255), rgb(52 35 131), rgb(255 255 255), rgb(48 144 255)) border-box;
  box-shadow:
    inset 1px 0 0 rgb(106 144 255 / 18%),
    0 0 24px rgb(55 115 255 / 10%);
}

.login-panel__brand,
.login-panel__title,
.login-form {
  position: relative;
  z-index: 1;
}

.login-panel__brand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: rgb(226 237 255 / 88%);
  font-size: 16px;
  font-weight: 600;
}

.login-panel__brand img {
  width: 124px;
  height: auto;
}

.login-panel__title {
  display: grid;
  gap: 6px;
  margin-top: auto;
}

.login-panel__title h2 {
  display: block;
  width: 100%;
  color: #f7fbff;
  font-weight: 800;
  line-height: 1.16;
  overflow: hidden;
  white-space: nowrap;
}

.login-panel__title p {
  display: block;
  width: 100%;
  color: rgb(210 224 255 / 62%);
  letter-spacing: 0.02em;
  overflow: hidden;
  white-space: nowrap;
}

.login-form {
  display: grid;
  gap: 22px;
  margin-top: 12px;
}

.login-field {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 74px;
  border: 1px solid rgb(74 132 255 / 46%);
  border-radius: 38px;
  background: linear-gradient(180deg, rgb(10 24 44 / 92%), rgb(8 19 36 / 84%));
  box-shadow:
    inset 0 0 0 1px rgb(117 179 255 / 8%),
    0 0 24px rgb(56 132 255 / 12%);
}

.login-field:focus-within {
  border-color: rgb(99 194 255 / 80%);
  box-shadow:
    0 0 0 2px rgb(71 151 255 / 20%),
    0 0 28px rgb(56 132 255 / 18%);
}

.login-field input {
  width: 100%;
  height: 100%;
  padding: 0 28px;
  border: 0;
  outline: none;
  color: #f2f7ff;
  background: transparent;
  font-size: 24px;
}

.login-field input::placeholder {
  color: rgb(205 222 255 / 34%);
}

.login-field--password input {
  padding-right: 70px;
}

.login-field__toggle {
  position: absolute;
  top: 50%;
  right: 22px;
  display: inline-flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  transform: translateY(-50%);
  opacity: 0.85;
}

.login-field__toggle img {
  width: 20px;
  height: 20px;
}

.login-form__error {
  margin-top: -8px;
  color: #ff8b9d;
  font-size: 14px;
  line-height: 1.4;
}

.login-form__submit {
  min-height: 74px;
  border: 0;
  border-radius: 38px;
  color: #f7fbff;
  background: linear-gradient(90deg, #4092ff 0%, #7969ff 100%);
  box-shadow: 0 12px 32px rgb(70 114 255 / 35%);
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 0.18em;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    opacity 0.2s ease;
}

.login-form__submit:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 16px 34px rgb(70 114 255 / 42%);
}

.login-form__submit:disabled {
  cursor: not-allowed;
  opacity: 0.58;
}

.login-form__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.login-form__remember {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: rgb(219 232 255 / 82%);
  font-size: 16px;
  cursor: pointer;
}

.login-form__remember input {
  width: 16px;
  height: 16px;
  accent-color: #4b8fff;
}

.login-form__link {
  border: 0;
  color: #54b7ff;
  background: transparent;
  font-size: 16px;
  cursor: pointer;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 1080px) {
  .login-screen {
    padding-top: 100px;
  }

  .login-screen__content {
    min-height: auto;
    grid-template-columns: 1fr;
  }

  .login-showcase {
    min-height: 320px;
    border-radius: 22px 22px 0 0;
  }

  .login-panel {
    border-radius: 0 0 22px 22px;
  }
}

@media (max-width: 720px) {
  .login-screen {
    padding: 88px 16px 20px;
  }

  .login-screen__header {
    top: 0;
    width: calc(100% - 20px);
  }

  .login-screen__header-frame {
    height: 74px;
    padding: 12px 48px 0;
  }

  .login-screen__header-frame h1 {
    font-size: 18px;
    letter-spacing: 0.04em;
  }

  .login-panel {
    padding: 28px 20px 24px;
    gap: 20px;
  }

  .login-panel__brand {
    font-size: 14px;
  }

  .login-panel__brand img {
    width: 100px;
  }

  .login-panel__title h2 {
    font-size: 20px;
  }

  .login-panel__title p,
  .login-form__remember,
  .login-form__link {
    font-size: 14px;
  }

  .login-field,
  .login-form__submit {
    min-height: 62px;
  }

  .login-field input {
    padding: 0 22px;
    font-size: 18px;
  }

  .login-form__submit {
    font-size: 24px;
  }

  .login-form__footer {
    flex-wrap: wrap;
  }
}
</style>
