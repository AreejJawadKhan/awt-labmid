import type { NextAuthOptions } from 'next-auth';
import { getServerSession } from 'next-auth';
import { getToken } from 'next-auth/jwt';
import CredentialsProvider from 'next-auth/providers/credentials';
import { cookies, headers } from 'next/headers';
import { apiFetch } from './api';
import { CORRELATION_HEADER, requestLogger } from './logger';
import type { Role } from './types';

export const authOptions: NextAuthOptions = {
  // Same lifetime as the API's access token (JWT_EXPIRES_IN=8h)
  session: { strategy: 'jwt', maxAge: 8 * 60 * 60 },
  pages: { signIn: '/login' },
  providers: [
    CredentialsProvider({
      name: 'Campus account',
      credentials: { username: {}, password: { type: 'password' } },
      async authorize(credentials, req) {
        const correlationId = req.headers?.[CORRELATION_HEADER] ?? crypto.randomUUID();
        const res = await apiFetch('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username: credentials?.username, password: credentials?.password }),
          cache: 'no-store',
          correlationId,
        });
        requestLogger(correlationId).info({ username: credentials?.username, ok: res.ok }, 'login attempt');
        if (!res.ok) return null;
        const { accessToken, user } = await res.json();
        return { id: String(user.id), name: user.name, role: user.role as Role, accessToken };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.accessToken = user.accessToken;
      }
      return token;
    },
    // The session carries the role. The API access token stays in the encrypted cookie only.
    session({ session, token }) {
      session.user.role = token.role;
      return session;
    },
  },
};

export const getSession = () => getServerSession(authOptions);

/** Reads the API access token on the server (Route Handlers, Server Components, Actions). */
export async function getApiToken() {
  const jar = await cookies();
  const req = {
    headers: Object.fromEntries(await headers()),
    cookies: Object.fromEntries(jar.getAll().map((c) => [c.name, c.value])),
  };
  const token = await getToken({ req: req as never });
  return token?.accessToken;
}
