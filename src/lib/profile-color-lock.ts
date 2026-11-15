import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Trava as linhas de `profiles` de duas pessoas dentro de uma transação (feature 013, research R2).
 * Cria antes as linhas que ainda não existem (`ON CONFLICT DO NOTHING`, cor padrão) para que o
 * `FOR UPDATE` tenha o que travar, e trava em ordem de `user_id` para nunca haver deadlock.
 * Quem chegar depois espera e então enxerga a cor já gravada pelo primeiro.
 */
export async function lockProfilePair(
  tx: Prisma.TransactionClient,
  firstUserId: string,
  secondUserId: string,
): Promise<void> {
  await tx.$executeRaw`
    INSERT INTO profiles (user_id, updated_at)
    VALUES (${firstUserId}::uuid, CURRENT_TIMESTAMP), (${secondUserId}::uuid, CURRENT_TIMESTAMP)
    ON CONFLICT (user_id) DO NOTHING
  `;
  await tx.$queryRaw`
    SELECT user_id FROM profiles
    WHERE user_id IN (${firstUserId}::uuid, ${secondUserId}::uuid)
    ORDER BY user_id
    FOR UPDATE
  `;
}
