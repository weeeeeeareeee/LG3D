import test from "node:test";
import assert from "node:assert/strict";

import {
  loginWithCredentials,
  logout,
  readLoginState,
  validateCredentials,
} from "./loginState.js";

function createMemoryStorage() {
  const store = new Map();

  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

test("validateCredentials rejects empty account and password", () => {
  assert.deepEqual(validateCredentials({ account: "", password: "" }), {
    valid: false,
    message: "请输入账号和密码",
  });
});

test("loginWithCredentials stores login flag and remembered account", () => {
  const storage = createMemoryStorage();

  const result = loginWithCredentials(
    {
      account: "demo-user",
      password: "secret",
      rememberAccount: true,
    },
    storage,
  );

  assert.equal(result.valid, true);
  assert.deepEqual(readLoginState(storage), {
    isLoggedIn: true,
    rememberedAccount: "demo-user",
  });
});

test("logout clears login flag but keeps remembered account", () => {
  const storage = createMemoryStorage();

  loginWithCredentials(
    {
      account: "remember-me",
      password: "secret",
      rememberAccount: true,
    },
    storage,
  );

  logout(storage);

  assert.deepEqual(readLoginState(storage), {
    isLoggedIn: false,
    rememberedAccount: "remember-me",
  });
});

test("loginWithCredentials clears remembered account when unchecked", () => {
  const storage = createMemoryStorage();

  loginWithCredentials(
    {
      account: "first-user",
      password: "secret",
      rememberAccount: true,
    },
    storage,
  );

  loginWithCredentials(
    {
      account: "next-user",
      password: "secret",
      rememberAccount: false,
    },
    storage,
  );

  assert.deepEqual(readLoginState(storage), {
    isLoggedIn: true,
    rememberedAccount: "",
  });
});
