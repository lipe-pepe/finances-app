-- Cor de cada usuário (feature 013).

-- CreateEnum
CREATE TYPE "user_color" AS ENUM ('red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'light_blue', 'blue', 'violet', 'purple', 'pink');

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN "color" "user_color" NOT NULL DEFAULT 'blue';

-- ===========================================================================================
-- SQL manual (Princípio V): o que o schema do Prisma não expressa.
-- ===========================================================================================

-- Casais existentes (FR-010): quem aceitou o convite fica com Amarelo, para as duas pessoas não
-- terminarem com a mesma cor padrão. Quem aceitou é o accepted_by do convite "accepted" entre os
-- dois membros; sem convite, é o membro com joined_at maior, desempate pelo maior user_id (mesma
-- regra de getCoupleContext). Quem não tem linha em profiles ganha uma só com a cor.
INSERT INTO "profiles" ("user_id", "color", "updated_at")
SELECT acceptor.user_id, 'yellow'::"user_color", CURRENT_TIMESTAMP
FROM (
  SELECT DISTINCT ON (cm."couple_id")
    cm."couple_id",
    cm."user_id"
  FROM "couple_members" cm
  LEFT JOIN "couple_members" other
    ON other."couple_id" = cm."couple_id" AND other."user_id" <> cm."user_id"
  LEFT JOIN "partner_invites" pi
    ON pi."status" = 'accepted' AND pi."accepted_by" = cm."user_id" AND pi."inviter_id" = other."user_id"
  ORDER BY
    cm."couple_id",
    (pi."id" IS NOT NULL) DESC,
    cm."joined_at" DESC,
    cm."user_id" DESC
) AS acceptor
ON CONFLICT ("user_id") DO UPDATE SET "color" = 'yellow';
