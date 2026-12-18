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
