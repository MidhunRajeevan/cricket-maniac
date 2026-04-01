import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  TOKEN: '@cm_token',
  REFRESH_TOKEN: '@cm_refresh_token',
  USER: '@cm_user',
};

export const setAuth = async (token, refreshToken, user) => {
  await AsyncStorage.multiSet([
    [KEYS.TOKEN, token],
    [KEYS.REFRESH_TOKEN, refreshToken || ''],
    [KEYS.USER, JSON.stringify(user)],
  ]);
};

export const getAuth = async () => {
  const results = await AsyncStorage.multiGet([KEYS.TOKEN, KEYS.USER]);
  const token = results[0][1];
  const user = results[1][1] ? JSON.parse(results[1][1]) : null;
  return { token, user };
};

export const getToken = async () => {
  return AsyncStorage.getItem(KEYS.TOKEN);
};

export const clearAuth = async () => {
  await AsyncStorage.multiRemove([KEYS.TOKEN, KEYS.REFRESH_TOKEN, KEYS.USER]);
};

export const isLoggedIn = async () => {
  const token = await AsyncStorage.getItem(KEYS.TOKEN);
  return !!token;
};

export const getUser = async () => {
  const userData = await AsyncStorage.getItem(KEYS.USER);
  return userData ? JSON.parse(userData) : null;
};
