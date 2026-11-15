-- Home do casal (feature 014): Educação sai das partes do Momento Presente e nasce a tabela de
-- gastos realizados do casal.

-- CreateTable
CREATE TABLE "couple_actual_expenses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "couple_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "category_id" UUID NOT NULL,
    "spent_on" DATE NOT NULL,
    "part" "present_part" NOT NULL DEFAULT 'essentials',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "couple_actual_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "couple_actual_expenses_couple_id_spent_on_idx" ON "couple_actual_expenses"("couple_id", "spent_on");

-- AddForeignKey
ALTER TABLE "couple_actual_expenses" ADD CONSTRAINT "couple_actual_expenses_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "couple_actual_expenses" ADD CONSTRAINT "couple_actual_expenses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ===========================================================================================
-- SQL manual (Princípio V): o que o schema do Prisma não expressa. A ordem importa.
-- ===========================================================================================

-- 1) Os gastos planejados e realizados de Educação viram Gastos Essenciais (a soma do mês não muda)
UPDATE "expenses" SET "part" = 'essentials' WHERE "part" = 'education';
UPDATE "actual_expenses" SET "part" = 'essentials' WHERE "part" = 'education';

-- 2) A divisão do Momento Presente fica com Essenciais (derivado) e Livre. O total do Momento
--    Presente (essential_percentage) não muda: o que era Educação passa a ser Essenciais.
ALTER TABLE "allocations" DROP CONSTRAINT "allocations_present_parts_check";
ALTER TABLE "allocations" DROP COLUMN "education_percentage";
ALTER TABLE "allocations" ADD CONSTRAINT "allocations_present_parts_check" CHECK ("free_percentage" >= 0 AND "free_percentage" <= "essential_percentage");

-- 3) O enum perde o valor "education": o Postgres não remove valores, então ele é recriado
ALTER TYPE "present_part" RENAME TO "present_part_old";
CREATE TYPE "present_part" AS ENUM ('essentials', 'free');

ALTER TABLE "expenses" ALTER COLUMN "part" DROP DEFAULT;
ALTER TABLE "expenses" ALTER COLUMN "part" TYPE "present_part" USING "part"::text::"present_part";
ALTER TABLE "expenses" ALTER COLUMN "part" SET DEFAULT 'essentials';

ALTER TABLE "actual_expenses" ALTER COLUMN "part" DROP DEFAULT;
ALTER TABLE "actual_expenses" ALTER COLUMN "part" TYPE "present_part" USING "part"::text::"present_part";
ALTER TABLE "actual_expenses" ALTER COLUMN "part" SET DEFAULT 'essentials';

-- A tabela nova foi criada acima com o enum antigo; troca para o novo antes de apagar o antigo
ALTER TABLE "couple_actual_expenses" ALTER COLUMN "part" DROP DEFAULT;
ALTER TABLE "couple_actual_expenses" ALTER COLUMN "part" TYPE "present_part" USING "part"::text::"present_part";
ALTER TABLE "couple_actual_expenses" ALTER COLUMN "part" SET DEFAULT 'essentials';

DROP TYPE "present_part_old";

-- 4) Gastos do casal: valor dentro do limite, FK do autor e RLS só de leitura para os membros.
--    A escrita passa apenas pelo servidor (Prisma), nas Server Actions (mesmo padrão da feature 012).
ALTER TABLE "couple_actual_expenses" ADD CONSTRAINT "couple_actual_expenses_amount_check" CHECK ("amount" > 0 AND "amount" <= 999999999.99);
ALTER TABLE "couple_actual_expenses" ADD CONSTRAINT "couple_actual_expenses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES auth.users("id") ON DELETE CASCADE;

ALTER TABLE "couple_actual_expenses" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "couple_actual_expenses_select_member" ON "couple_actual_expenses" FOR SELECT TO authenticated
  USING ("couple_id" = public.my_couple_id());
