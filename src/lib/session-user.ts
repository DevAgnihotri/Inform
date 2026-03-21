import { Session } from "next-auth";
import { prisma } from "@/lib/prisma";

export async function resolveSessionUserId(session: Session | null): Promise<string | null> {
  if (!session?.user?.email) {
    return null;
  }

  const dbUser = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true },
  });

  return dbUser?.id ?? null;
}
