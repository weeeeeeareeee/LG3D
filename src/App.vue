<script setup>
import { computed, ref } from "vue";
import LoginPage from "./components/login/LoginPage.vue";
import {
  loginWithCredentials,
  logout,
  readLoginState,
} from "./components/login/loginState.js";
import TwinDashboardView from "./components/twin/TwinDashboardView.vue";

const authState = ref(readLoginState());
const loginError = ref("");

const rememberedAccount = computed(() => authState.value.rememberedAccount);
const isLoggedIn = computed(() => authState.value.isLoggedIn);

function handleLogin(credentials) {
  const result = loginWithCredentials(credentials);
  if (!result.valid) {
    loginError.value = result.message;
    return;
  }

  authState.value = result.state;
  loginError.value = "";
}

function handleLogout() {
  logout();
  authState.value = readLoginState();
  loginError.value = "";
}
</script>

<template>
  <LoginPage
    v-if="!isLoggedIn"
    :initial-account="rememberedAccount"
    :error-message="loginError"
    @submit="handleLogin"
  />
  <TwinDashboardView
    v-else
    @logout="handleLogout"
  />
</template>
