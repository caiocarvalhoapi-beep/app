import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../services/api';
import { getDeviceId, getDeviceFingerprint } from '../utils/device';

type User = {
  id: string;
  email: string;
  name: string;
  role: string;
  token: string;
  specialty?: string;
  monthly_goal?: string;
  instagram_handle?: string;
  sales_mode?: boolean;
} | null;

type AuthContextType = {
  user: User;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<NonNullable<User>>) => void;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  updateUser: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const stored = await AsyncStorage.getItem('kreator_user');
      if (stored) {
        const parsed = JSON.parse(stored);
        // Validate token
        const me = await api.getMe(parsed.token);
        setUser({ ...parsed, ...me, id: me._id || parsed.id });
      }
    } catch {
      await AsyncStorage.removeItem('kreator_user');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const data = await api.login(email, password);
    const userData = { ...data, id: data.id };
    setUser(userData);
    await AsyncStorage.setItem('kreator_user', JSON.stringify(userData));
  };

  const register = async (name: string, email: string, password: string) => {
    const deviceId = await getDeviceId();
    const fingerprint = getDeviceFingerprint();
    const data = await api.register(name, email, password, deviceId, fingerprint);
    const userData = { ...data, id: data.id };
    setUser(userData);
    await AsyncStorage.setItem('kreator_user', JSON.stringify(userData));
  };

  const logout = async () => {
    try {
      if (user?.token) await api.logout(user.token);
    } catch {}
    setUser(null);
    await AsyncStorage.removeItem('kreator_user');
  };

  const updateUser = (data: Partial<NonNullable<User>>) => {
    if (user) {
      const updated = { ...user, ...data };
      setUser(updated);
      AsyncStorage.setItem('kreator_user', JSON.stringify(updated));
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
