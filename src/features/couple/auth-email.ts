import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Email de um usuário, lido de `auth.users` (só leitura; o schema auth nunca é alterado). Usado
 * quando a pessoa não tem nome no perfil: o parceiro (aba Casal) e quem convidou (confirmação).
 */
export async function getAuthEmail(userId: string): Promise<string> {
  const rows = await prisma.$queryRaw<{ email: string | null }[]>`
    SELECT email FROM auth.users WHERE id = ${userId}::uuid
  `;
  return rows[0]?.email ?? "";
}
