const TOKEN_KEY = 'cm_admin_token';
const REFRESH_TOKEN_KEY = 'cm_admin_refresh_token';
const USER_KEY = 'cm_admin_user';

export const setAuth = (token, refreshToken, user) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const getAuth = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  const userRaw = localStorage.getItem(USER_KEY);
  const user = userRaw ? JSON.parse(userRaw) : null;
  return { token, user };
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const getUser = () => {
  const userRaw = localStorage.getItem(USER_KEY);
  return userRaw ? JSON.parse(userRaw) : null;
};

export const clearAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

export const isLoggedIn = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  return Boolean(token);
};

export const isAdmin = () => {
  const user = getUser();
  return user?.role === 'admin';
};
