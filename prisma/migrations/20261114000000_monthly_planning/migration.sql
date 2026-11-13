-- Planejamento por mês (feature 010): ganhos, gastos planejados, metas e a divisão da receita passam
-- a pertencer a um mês ("month" = dia 1 do mês). Todos os dados existentes são de novembro de 2026
-- (confirmado na clarificação da spec), por isso o DEFAULT só existe durante a migração.

-- AlterTable
ALTER TABLE "incomes" ADD COLUMN "month" DATE NOT NULL DEFAULT '2026-11-01';
ALTER TABLE "expenses" ADD COLUMN "month" DATE NOT NULL DEFAULT '2026-11-01';
ALTER TABLE "goals" ADD COLUMN "month" DATE NOT NULL DEFAULT '2026-11-01';
ALTER TABLE "allocations" ADD COLUMN "month" DATE NOT NULL DEFAULT '2026-11-01';

-- Sem default permanente: toda gravação informa o mês, para nunca cair no mês errado
ALTER TABLE "incomes" ALTER COLUMN "month" DROP DEFAULT;
ALTER TABLE "expenses" ALTER COLUMN "month" DROP DEFAULT;
ALTER TABLE "goals" ALTER COLUMN "month" DROP DEFAULT;
ALTER TABLE "allocations" ALTER COLUMN "month" DROP DEFAULT;

-- Uma divisão da receita por usuário e mês
ALTER TABLE "allocations" DROP CONSTRAINT "allocations_pkey";
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_pkey" PRIMARY KEY ("user_id", "month");

-- DropIndex / CreateIndex
DROP INDEX "incomes_user_id_created_at_idx";
DROP INDEX "expenses_user_id_created_at_idx";
DROP INDEX "goals_user_id_created_at_idx";
CREATE INDEX "incomes_user_id_month_idx" ON "incomes"("user_id", "month");
CREATE INDEX "expenses_user_id_month_idx" ON "expenses"("user_id", "month");
CREATE INDEX "goals_user_id_month_idx" ON "goals"("user_id", "month");


-- ===========================================================================================
-- SQL manual (Princípio V): o que o schema do Prisma não expressa.
-- ===========================================================================================

-- O mês é sempre o dia 1
ALTER TABLE "incomes" ADD CONSTRAINT "incomes_month_check" CHECK (EXTRACT(DAY FROM "month") = 1);
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_month_check" CHECK (EXTRACT(DAY FROM "month") = 1);
ALTER TABLE "goals" ADD CONSTRAINT "goals_month_check" CHECK (EXTRACT(DAY FROM "month") = 1);
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_month_check" CHECK (EXTRACT(DAY FROM "month") = 1);

-- Mês que pode ser alterado agora, no fuso da aplicação (o mesmo "hoje" do Controle)
CREATE OR REPLACE FUNCTION public.current_planning_month() RETURNS date
  LANGUAGE sql STABLE
  SET search_path = ''
  AS $$ SELECT date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo')::date $$;

-- Meses fechados não podem ser alterados nem pela API do Supabase (FR-009). A leitura continua
-- liberada para o próprio usuário em qualquer mês; o Prisma ignora o RLS, e as Server Actions
-- aplicam a mesma regra filtrando pelo mês atual.
DROP POLICY "incomes_insert_own" ON "incomes";
DROP POLICY "incomes_update_own" ON "incomes";
DROP POLICY "incomes_delete_own" ON "incomes";
CREATE POLICY "incomes_insert_own" ON "incomes" FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = "user_id" AND "month" >= public.current_planning_month());
CREATE POLICY "incomes_update_own" ON "incomes" FOR UPDATE TO authenticated
  USING (auth.uid() = "user_id" AND "month" >= public.current_planning_month())
  WITH CHECK (auth.uid() = "user_id" AND "month" >= public.current_planning_month());
CREATE POLICY "incomes_delete_own" ON "incomes" FOR DELETE TO authenticated
  USING (auth.uid() = "user_id" AND "month" >= public.current_planning_month());

DROP POLICY "expenses_insert_own" ON "expenses";
DROP POLICY "expenses_update_own" ON "expenses";
DROP POLICY "expenses_delete_own" ON "expenses";
CREATE POLICY "expenses_insert_own" ON "expenses" FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = "user_id" AND "month" >= public.current_planning_month());
CREATE POLICY "expenses_update_own" ON "expenses" FOR UPDATE TO authenticated
  USING (auth.uid() = "user_id" AND "month" >= public.current_planning_month())
  WITH CHECK (auth.uid() = "user_id" AND "month" >= public.current_planning_month());
CREATE POLICY "expenses_delete_own" ON "expenses" FOR DELETE TO authenticated
  USING (auth.uid() = "user_id" AND "month" >= public.current_planning_month());

DROP POLICY "goals_insert_own" ON "goals";
DROP POLICY "goals_update_own" ON "goals";
DROP POLICY "goals_delete_own" ON "goals";
CREATE POLICY "goals_insert_own" ON "goals" FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = "user_id" AND "month" >= public.current_planning_month());
CREATE POLICY "goals_update_own" ON "goals" FOR UPDATE TO authenticated
  USING (auth.uid() = "user_id" AND "month" >= public.current_planning_month())
  WITH CHECK (auth.uid() = "user_id" AND "month" >= public.current_planning_month());
CREATE POLICY "goals_delete_own" ON "goals" FOR DELETE TO authenticated
  USING (auth.uid() = "user_id" AND "month" >= public.current_planning_month());

DROP POLICY "allocations_insert_own" ON "allocations";
DROP POLICY "allocations_update_own" ON "allocations";
DROP POLICY "allocations_delete_own" ON "allocations";
CREATE POLICY "allocations_insert_own" ON "allocations" FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = "user_id" AND "month" >= public.current_planning_month());
CREATE POLICY "allocations_update_own" ON "allocations" FOR UPDATE TO authenticated
  USING (auth.uid() = "user_id" AND "month" >= public.current_planning_month())
  WITH CHECK (auth.uid() = "user_id" AND "month" >= public.current_planning_month());
CREATE POLICY "allocations_delete_own" ON "allocations" FOR DELETE TO authenticated
  USING (auth.uid() = "user_id" AND "month" >= public.current_planning_month());
