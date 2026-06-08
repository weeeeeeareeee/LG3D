export const LOGIN_STORAGE_KEY = "fake-login:isLoggedIn";
export const REMEMBERED_ACCOUNT_KEY = "fake-login:rememberedAccount";

function resolveStorage(storage) {
  if (storage) {
    return storage;
  }

  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function readBoolean(storage, key) {
  return storage?.getItem(key) === "true";
}

function readString(storage, key) {
  return storage?.getItem(key) ?? "";
}

export function validateCredentials(credentials) {
  const account = credentials?.account?.trim() ?? "";
  const password = credentials?.password?.trim() ?? "";

  if (!account || !password) {
    return {
      valid: false,
      message: "请输入账号和密码",
    };
  }

  return {
    valid: true,
    message: "",
  };
}

export function readLoginState(storage) {
  const targetStorage = resolveStorage(storage);

  return {
    isLoggedIn: readBoolean(targetStorage, LOGIN_STORAGE_KEY),
    rememberedAccount: readString(targetStorage, REMEMBERED_ACCOUNT_KEY),
  };
}

export function loginWithCredentials(credentials, storage) {
  const validation = validateCredentials(credentials);
  if (!validation.valid) {
    return validation;
  }

  const targetStorage = resolveStorage(storage);
  const account = credentials.account.trim();

  targetStorage?.setItem(LOGIN_STORAGE_KEY, "true");

  if (credentials.rememberAccount) {
    targetStorage?.setItem(REMEMBERED_ACCOUNT_KEY, account);
  } else {
    targetStorage?.removeItem(REMEMBERED_ACCOUNT_KEY);
  }

  return {
    valid: true,
    message: "",
    state: readLoginState(targetStorage),
  };
}

export function logout(storage) {
  const targetStorage = resolveStorage(storage);
  targetStorage?.removeItem(LOGIN_STORAGE_KEY);
}
