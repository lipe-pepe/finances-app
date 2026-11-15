-- Planejamento do casal (feature 012): tabelas do casal e acesso do parceiro à renda.

-- CreateEnum
CREATE TYPE "couple_expense_group" AS ENUM ('essentials', 'free');

-- CreateTable
CREATE TABLE "couple_plannings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "couple_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "income_saved_at" TIMESTAMPTZ(6),
    "expenses_saved_at" TIMESTAMPTZ(6),
    "confirmed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "couple_plannings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "couple_expenses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "couple_planning_id" UUID NOT NULL,
    "group" "couple_expense_group" NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "category_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "couple_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "couple_goals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "couple_planning_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "category_id" UUID,
    "position" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "couple_goals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "couple_plannings_couple_id_month_key" ON "couple_plannings"("couple_id", "month");
CREATE INDEX "couple_expenses_couple_planning_id_group_position_idx" ON "couple_expenses"("couple_planning_id", "group", "position");
CREATE INDEX "couple_goals_couple_planning_id_position_idx" ON "couple_goals"("couple_planning_id", "position");

-- AddForeignKey
ALTER TABLE "couple_plannings" ADD CONSTRAINT "couple_plannings_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "couple_expenses" ADD CONSTRAINT "couple_expenses_couple_planning_id_fkey" FOREIGN KEY ("couple_planning_id") REFERENCES "couple_plannings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "couple_expenses" ADD CONSTRAINT "couple_expenses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "couple_goals" ADD CONSTRAINT "couple_goals_couple_planning_id_fkey" FOREIGN KEY ("couple_planning_id") REFERENCES "couple_plannings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "couple_goals" ADD CONSTRAINT "couple_goals_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ===========================================================================================
-- SQL manual (Princípio V): o que o schema do Prisma não expressa.
-- ===========================================================================================

-- Mês sempre no dia 1 e valores dentro do limite (mesmas regras das tabelas do Planejamento)
ALTER TABLE "couple_plannings" ADD CONSTRAINT "couple_plannings_month_check" CHECK (EXTRACT(DAY FROM "month") = 1);
ALTER TABLE "couple_expenses" ADD CONSTRAINT "couple_expenses_amount_check" CHECK ("amount" > 0 AND "amount" <= 999999999.99);
ALTER TABLE "couple_goals" ADD CONSTRAINT "couple_goals_amount_check" CHECK ("amount" > 0 AND "amount" <= 999999999.99);

-- RLS: só leitura para os membros do casal; escrita apenas pelo servidor (Prisma), nas Server
-- Actions (mesmo padrão das tabelas do casal da feature 011)
ALTER TABLE "couple_plannings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "couple_expenses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "couple_goals" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "couple_plannings_select_member" ON "couple_plannings" FOR SELECT TO authenticated
  USING ("couple_id" = public.my_couple_id());
CREATE POLICY "couple_expenses_select_member" ON "couple_expenses" FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM "couple_plannings" p
    WHERE p."id" = "couple_expenses"."couple_planning_id" AND p."couple_id" = public.my_couple_id()
  ));
CREATE POLICY "couple_goals_select_member" ON "couple_goals" FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM "couple_plannings" p
    WHERE p."id" = "couple_goals"."couple_planning_id" AND p."couple_id" = public.my_couple_id()
  ));

-- A renda é compartilhada: o parceiro lê e altera as rendas do outro membro (FR-016a). A escrita
-- só vale no mês atual, igual às políticas *_own. Nenhuma política de parceiro em allocations,
-- expenses, goals ou actual_expenses (FR-032).
CREATE POLICY "incomes_select_partner" ON "incomes" FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.couple_members m
    WHERE m.user_id = "incomes"."user_id" AND m.couple_id = public.my_couple_id()
  ));
CREATE POLICY "incomes_insert_partner" ON "incomes" FOR INSERT TO authenticated
  WITH CHECK (
    "month" >= public.current_planning_month()
    AND EXISTS (
      SELECT 1 FROM public.couple_members m
      WHERE m.user_id = "incomes"."user_id" AND m.couple_id = public.my_couple_id()
    )
  );
CREATE POLICY "incomes_update_partner" ON "incomes" FOR UPDATE TO authenticated
  USING (
    "month" >= public.current_planning_month()
    AND EXISTS (
      SELECT 1 FROM public.couple_members m
      WHERE m.user_id = "incomes"."user_id" AND m.couple_id = public.my_couple_id()
    )
  )
  WITH CHECK (
    "month" >= public.current_planning_month()
    AND EXISTS (
      SELECT 1 FROM public.couple_members m
      WHERE m.user_id = "incomes"."user_id" AND m.couple_id = public.my_couple_id()
    )
  );
CREATE POLICY "incomes_delete_partner" ON "incomes" FOR DELETE TO authenticated
  USING (
    "month" >= public.current_planning_month()
    AND EXISTS (
      SELECT 1 FROM public.couple_members m
      WHERE m.user_id = "incomes"."user_id" AND m.couple_id = public.my_couple_id()
    )
  );
