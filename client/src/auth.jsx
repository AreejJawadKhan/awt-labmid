import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { api, API_URL } from './api';

const AuthContext = createContext(null);
const STORAGE_KEY = 'cui-booking-auth';

function loadStored() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null; } catch { return null; }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadStored); // { token, user }
  const [socket, setSocket] = useState(null);

  // One socket per logged-in session; the JWT goes in the handshake `auth`
  useEffect(() => {
    if (!auth?.token) return undefined;
    const s = io(API_URL, { auth: { token: auth.token } });
    s.on('connect_error', (err) => {
      if (err.message === 'INVALID_TOKEN') logout();
    });
    setSocket(s);
    return () => { s.close(); setSocket(null); };
  }, [auth?.token]);

  function save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setAuth(data);
  }
  async function login(email, password) {
    save(await api('/auth/login', { method: 'POST', body: { email, password } }));
  }
  async function register(name, email, password) {
    save(await api('/auth/register', { method: 'POST', body: { name, email, password } }));
  }
  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setAuth(null);
  }

  const value = useMemo(() => ({
    token: auth?.token,
    user: auth?.user,
    isStaff: auth?.user?.role === 'staff' || auth?.user?.role === 'admin',
    socket,
    login, register, logout,
    // api() bound to the current token; logs out on 401
    call: async (path, opts = {}) => {
      try { return await api(path, { ...opts, token: auth?.token }); }
      catch (e) { if (e.status === 401) logout(); throw e; }
    },
  }), [auth, socket]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/**
 * Run fn after the socket reconnects (server restart, Wi-Fi drop). Events sent
 * while we were disconnected are lost, so pages refetch to catch up.
 */
export function useOnReconnect(fn) {
  const { socket } = useAuth();
  useEffect(() => {
    if (!socket) return undefined;
    socket.io.on('reconnect', fn);
    return () => socket.io.off('reconnect', fn);
  }, [socket, fn]);
}

/** Subscribe to a socket event for the lifetime of a component. */
export function useSocketEvent(event, handler) {
  const { socket } = useAuth();
  useEffect(() => {
    if (!socket) return undefined;
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [socket, event, handler]);
}
