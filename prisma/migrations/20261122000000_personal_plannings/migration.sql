-- Planejamento individual confirmado (feature 015): estado do fluxo individual por usuário e mês.

-- CreateTable
CREATE TABLE "personal_plannings" (
    "user_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "income_saved_at" TIMESTAMPTZ(6),
    "expenses_saved_at" TIMESTAMPTZ(6),
    "confirmed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "personal_plannings_pkey" PRIMARY KEY ("user_id","month")
);

-- Chave estrangeira para auth.users (fora do schema gerenciado pelo Prisma), como nas outras tabelas.
ALTER TABLE "personal_plannings" ADD CONSTRAINT "personal_plannings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES auth.users("id") ON DELETE CASCADE;

-- RLS: cada usuário lê só as próprias linhas. A escrita passa só pelo servidor (Prisma),
-- então não há políticas de insert, update nem delete.
ALTER TABLE "personal_plannings" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "personal_plannings_select_own" ON "personal_plannings"
  FOR SELECT TO authenticated USING ("user_id" = auth.uid());

-- Backfill (FR-004): todo mês que já tem ganho passa a contar como confirmado, para que nenhum
-- mês mude de estado no dia da migração.
INSERT INTO "personal_plannings" ("user_id", "month", "income_saved_at", "expenses_saved_at", "confirmed_at", "updated_at")
SELECT DISTINCT "user_id", "month", now(), now(), now(), now() FROM "incomes";
