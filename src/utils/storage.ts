import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'JEKK_DRIVER_TOKEN';
const USER_KEY = 'JEKK_DRIVER_USER';

export interface StoredUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
}

// Token helpers
export async function saveToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function removeToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

// User helpers
export async function saveUser(user: StoredUser): Promise<void> {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function getUser(): Promise<StoredUser | null> {
  const data = await AsyncStorage.getItem(USER_KEY);
  return data ? JSON.parse(data) : null;
}

export async function removeUser(): Promise<void> {
  await AsyncStorage.removeItem(USER_KEY);
}

// Clear all auth data (logout)
export async function clearAuth(): Promise<void> {
  await Promise.all([removeToken(), removeUser()]);
}
