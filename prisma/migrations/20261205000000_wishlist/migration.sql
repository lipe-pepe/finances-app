-- Lista de desejos (feature 021): desejos individuais e do casal, e a origem do gasto livre
-- criado a partir de um desejo.
-- AlterTable
ALTER TABLE "expenses" ADD COLUMN     "wish_id" UUID;

-- AlterTable
ALTER TABLE "couple_expenses" ADD COLUMN     "couple_wish_id" UUID;

-- CreateTable
CREATE TABLE "wishes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "url" VARCHAR(2048),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "wishes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "couple_wishes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "couple_id" UUID NOT NULL,
    "created_by" UUID,
    "name" VARCHAR(100) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "url" VARCHAR(2048),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "couple_wishes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "wishes_user_id_created_at_idx" ON "wishes"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "couple_wishes_couple_id_created_at_idx" ON "couple_wishes"("couple_id", "created_at");

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_wish_id_fkey" FOREIGN KEY ("wish_id") REFERENCES "wishes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couple_expenses" ADD CONSTRAINT "couple_expenses_couple_wish_id_fkey" FOREIGN KEY ("couple_wish_id") REFERENCES "couple_wishes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couple_wishes" ADD CONSTRAINT "couple_wishes_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE CASCADE ON UPDATE CASCADE;



-- ===========================================================================================
-- SQL manual (Princípio V): o que o schema do Prisma não expressa.
-- ===========================================================================================

-- 1) Donos: o desejo individual some com a conta; o autor do desejo do casal vira nulo
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES auth.users("id") ON DELETE CASCADE;
ALTER TABLE "couple_wishes" ADD CONSTRAINT "couple_wishes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES auth.users("id") ON DELETE SET NULL;

-- 2) Valor dentro do limite e link só http(s), já normalizado pela aplicação
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_amount_check" CHECK ("amount" > 0 AND "amount" <= 999999999.99);
ALTER TABLE "couple_wishes" ADD CONSTRAINT "couple_wishes_amount_check" CHECK ("amount" > 0 AND "amount" <= 999999999.99);
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_url_check" CHECK ("url" IS NULL OR "url" ~* '^https?://');
ALTER TABLE "couple_wishes" ADD CONSTRAINT "couple_wishes_url_check" CHECK ("url" IS NULL OR "url" ~* '^https?://');

-- 3) Só gastos livres têm desejo de origem
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_wish_only_free" CHECK ("wish_id" IS NULL OR "part" = 'free');
ALTER TABLE "couple_expenses" ADD CONSTRAINT "couple_expenses_wish_only_free" CHECK ("couple_wish_id" IS NULL OR "group" = 'free');

-- 4) O mesmo desejo entra uma vez só no planejamento do mês (inclusive na corrida do casal)
CREATE UNIQUE INDEX "expenses_user_month_wish_key" ON "expenses"("user_id", "month", "wish_id") WHERE "wish_id" IS NOT NULL;
CREATE UNIQUE INDEX "couple_expenses_planning_wish_key" ON "couple_expenses"("couple_planning_id", "couple_wish_id") WHERE "couple_wish_id" IS NOT NULL;

-- 5) RLS só de leitura: a escrita passa apenas pelas Server Actions (Prisma)
ALTER TABLE "wishes" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "wishes_select_own" ON "wishes" FOR SELECT TO authenticated
  USING ("user_id" = auth.uid());

ALTER TABLE "couple_wishes" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "couple_wishes_select_member" ON "couple_wishes" FOR SELECT TO authenticated
  USING ("couple_id" = public.my_couple_id());
