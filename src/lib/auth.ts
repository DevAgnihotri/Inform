import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

import { prisma } from "./prisma";

const providers: NextAuthOptions["providers"] = [];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

providers.push(
  CredentialsProvider({
    id: "credentials",
    name: "credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) {
        throw new Error("Invalid credentials");
      }

      const user = await prisma.user.findUnique({
        where: { email: credentials.email },
      });

      if (!user || !user.password) {
        throw new Error("Invalid credentials");
      }

      const isPasswordValid = await bcrypt.compare(
        credentials.password,
        user.password
      );

      if (!isPasswordValid) {
        throw new Error("Invalid credentials");
      }

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.image,
        isAnonymous: user.isAnonymous,
      };
    },
  })
);

providers.push(
  CredentialsProvider({
    id: "anonymous",
    name: "Anonymous",
    credentials: {},
    async authorize() {
      try {
        const user = await prisma.user.create({
          data: {
            isAnonymous: true,
            name: "Guest User",
          },
        });
        
        return {
          id: user.id,
          name: user.name,
          email: null,
          image: null,
          isAnonymous: true,
        };
      } catch (error) {
        console.error("Error creating anonymous user:", error);
        throw new Error("Could not create anonymous user");
      }
    },
  })
);

export const authOptions: NextAuthOptions = {
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        try {
          const existingUser = await prisma.user.findUnique({
            where: { email: user.email },
          });

          if (!existingUser) {
            const hashedPassword = await bcrypt.hash(
              randomBytes(32).toString("hex"),
              10
            );

            await prisma.user.create({
              data: {
                email: user.email,
                name: user.name || "",
                password: hashedPassword,
              },
            });
          } else if (!existingUser.password) {
            const hashedPassword = await bcrypt.hash(
              randomBytes(32).toString("hex"),
              10
            );

            await prisma.user.update({
              where: { id: existingUser.id },
              data: {
                password: hashedPassword,
              },
            });
          }
        } catch (error) {
          console.error("Error during Google sign-in:", error);
          return false;
        }
      }
      return true;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        // Use cached data from JWT token instead of database lookup
        // This makes session access instant instead of waiting for DB
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore - augmenting session user with id
        session.user.id = token.sub;
        session.user.name = token.name as string | null;
        session.user.email = token.email as string | null;
        session.user.image = token.image as string | null;
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore - adding isAnonymous to session
        session.user.isAnonymous = token.isAnonymous as boolean || false;
      }
      return session;
    },
    async jwt({ token, user, account }) {
      if (user) {
        // Store user data in the token to avoid database lookups in session callback
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore - augmenting token with user data
        token.id = (user as { id?: string }).id;
        token.sub = (user as { id?: string }).id;
        token.name = user.name;
        token.email = user.email;
        token.image = user.image;
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore - adding isAnonymous to token
        token.isAnonymous = (user as { isAnonymous?: boolean }).isAnonymous || false;
      }

      // For Google OAuth, map token subject to the local DB user ID.
      // This prevents FK errors when APIs use session.user.id as userId.
      if (account?.provider === "google" && token.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email as string },
          select: { id: true, name: true, email: true, image: true, isAnonymous: true },
        });

        if (dbUser) {
          token.sub = dbUser.id;
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore - augmenting token with user data
          token.id = dbUser.id;
          token.name = dbUser.name;
          token.email = dbUser.email;
          token.image = dbUser.image;
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore - adding isAnonymous to token
          token.isAnonymous = dbUser.isAnonymous;
        }
      }
      return token;
    },
  },
  pages: {
    signIn: "/auth/signin",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
