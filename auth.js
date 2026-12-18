// auth.js
import NextAuth from 'next-auth';
import { authConfig } from './auth.config.js';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import { db } from './lib/db.js';
import bcrypt from 'bcryptjs';

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(72),
});

export const { auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    // BE-01: re-read the account on every server-side session check, so a suspended
    // account loses access at once and a role change takes effect without a new login.
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        return token;
      }
      if (!token?.sub) return null;
      const current = await db.user.findUnique({ where: { id: token.sub }, select: { isActive: true, role: true } });
      if (!current || !current.isActive) return null;
      token.role = current.role;
      return token;
    },
  },
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsedCredentials = loginSchema.safeParse(credentials);
        if (parsedCredentials.success) {
          const { email, password } = parsedCredentials.data;

          const user = await db.user.findUnique({ where: { email } });
          if (!user || !user.isActive) return null;
          const passwordsMatch = await bcrypt.compare(password, user.passwordHash);
          if (passwordsMatch) return user;
        }
        return null;
      },
    }),
  ],
});
