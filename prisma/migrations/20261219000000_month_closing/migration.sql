-- Fechamento do mês (feature 025): estado do acerto do casal e dispensa da faixa do começo do mês.

-- CreateEnum
CREATE TYPE "closing_view" AS ENUM ('individual', 'couple');

-- CreateTable
CREATE TABLE "couple_settlements" (
    "couple_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "settled_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "couple_settlements_pkey" PRIMARY KEY ("couple_id","month")
);

-- CreateTable
CREATE TABLE "closing_dismissals" (
    "user_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "view" "closing_view" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "closing_dismissals_pkey" PRIMARY KEY ("user_id","month","view")
);

-- AddForeignKey
ALTER TABLE "couple_settlements" ADD CONSTRAINT "couple_settlements_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ===========================================================================================
-- SQL manual (Princípio V): o que o schema do Prisma não expressa.
-- ===========================================================================================

-- FK do usuário para o Supabase Auth (o schema auth não é do projeto)
ALTER TABLE "closing_dismissals" ADD CONSTRAINT "closing_dismissals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES auth.users("id") ON DELETE CASCADE;

-- RLS só de leitura. A escrita passa apenas pelo servidor (Prisma), nas Server Actions.
ALTER TABLE "couple_settlements" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "couple_settlements_select_member" ON "couple_settlements" FOR SELECT TO authenticated
  USING ("couple_id" = public.my_couple_id());

ALTER TABLE "closing_dismissals" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "closing_dismissals_select_own" ON "closing_dismissals" FOR SELECT TO authenticated
  USING ("user_id" = auth.uid());
