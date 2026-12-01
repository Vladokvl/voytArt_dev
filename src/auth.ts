import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { authConfig } from './auth.config'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { headers } from 'next/headers'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

// Pre-computed constant dummy bcrypt hash to mitigate email enumeration via timing attacks
const DUMMY_HASH = '$2a$10$w6KzX68Qyv2k1KzC06QWTeO6mY1q3.a8.L8Nq5B1V.H7BfWf7dE9S'

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        try {
          const headerList = await headers()
          const ip = getClientIp(headerList)
          const rl = rateLimit(`auth_credentials:${ip}`, { limit: 10, windowMs: 15 * 60 * 1000 })
          if (!rl.allowed) {
            console.warn(`[Auth] Rate limit exceeded for IP: ${ip}`)
            return null
          }
        } catch {
          // If headers() is unavailable in non-request contexts
        }

        const normalizedEmail = (credentials.email as string).toLowerCase().trim()
        const user = await db.adminUser.findUnique({
          where: { email: normalizedEmail },
        })

        if (!user) {
          // Constant-time execution: hash comparison even if user does not exist
          await bcrypt.compare(credentials.password as string, DUMMY_HASH)
          return null
        }

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.passwordHash
        )
        if (!isValid) return null

        return { id: user.id, email: user.email }
      },
    }),
  ],
  session: { strategy: 'jwt' },
})