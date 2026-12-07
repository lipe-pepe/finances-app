-- Listas (feature 023): as listas de desejos viram listas de Pendências, Desejos e Metas.
-- Escrita à mão para preservar os desejos e os vínculos existentes (FR-010): tudo é RENAME, sem
-- apagar nem recriar tabelas ou colunas.

-- 1) Tipo da lista
CREATE TYPE "list_kind" AS ENUM ('pending', 'wish', 'goal');

-- 2) Tabelas, constraints e políticas com os nomes novos
ALTER TABLE "wishes" RENAME TO "list_items";
ALTER TABLE "couple_wishes" RENAME TO "couple_list_items";

ALTER TABLE "list_items" RENAME CONSTRAINT "wishes_pkey" TO "list_items_pkey";
ALTER TABLE "list_items" RENAME CONSTRAINT "wishes_user_id_fkey" TO "list_items_user_id_fkey";
ALTER TABLE "list_items" RENAME CONSTRAINT "wishes_category_id_fkey" TO "list_items_category_id_fkey";
ALTER TABLE "list_items" RENAME CONSTRAINT "wishes_amount_check" TO "list_items_amount_check";
ALTER TABLE "list_items" RENAME CONSTRAINT "wishes_url_check" TO "list_items_url_check";

ALTER TABLE "couple_list_items" RENAME CONSTRAINT "couple_wishes_pkey" TO "couple_list_items_pkey";
ALTER TABLE "couple_list_items" RENAME CONSTRAINT "couple_wishes_couple_id_fkey" TO "couple_list_items_couple_id_fkey";
ALTER TABLE "couple_list_items" RENAME CONSTRAINT "couple_wishes_created_by_fkey" TO "couple_list_items_created_by_fkey";
ALTER TABLE "couple_list_items" RENAME CONSTRAINT "couple_wishes_category_id_fkey" TO "couple_list_items_category_id_fkey";
ALTER TABLE "couple_list_items" RENAME CONSTRAINT "couple_wishes_amount_check" TO "couple_list_items_amount_check";
ALTER TABLE "couple_list_items" RENAME CONSTRAINT "couple_wishes_url_check" TO "couple_list_items_url_check";

ALTER POLICY "wishes_select_own" ON "list_items" RENAME TO "list_items_select_own";
ALTER POLICY "couple_wishes_select_member" ON "couple_list_items" RENAME TO "couple_list_items_select_member";

-- 3) Os itens existentes são desejos; novos itens precisam informar o tipo
ALTER TABLE "list_items" ADD COLUMN "kind" "list_kind" NOT NULL DEFAULT 'wish';
ALTER TABLE "list_items" ALTER COLUMN "kind" DROP DEFAULT;
ALTER TABLE "couple_list_items" ADD COLUMN "kind" "list_kind" NOT NULL DEFAULT 'wish';
ALTER TABLE "couple_list_items" ALTER COLUMN "kind" DROP DEFAULT;

-- 4) Categoria opcional só em metas; meta não tem link
ALTER TABLE "list_items" ALTER COLUMN "category_id" DROP NOT NULL;
ALTER TABLE "couple_list_items" ALTER COLUMN "category_id" DROP NOT NULL;
ALTER TABLE "list_items" ADD CONSTRAINT "list_items_goal_no_url" CHECK ("kind" <> 'goal' OR "url" IS NULL);
ALTER TABLE "list_items" ADD CONSTRAINT "list_items_category_required" CHECK ("kind" = 'goal' OR "category_id" IS NOT NULL);
ALTER TABLE "couple_list_items" ADD CONSTRAINT "couple_list_items_goal_no_url" CHECK ("kind" <> 'goal' OR "url" IS NULL);
ALTER TABLE "couple_list_items" ADD CONSTRAINT "couple_list_items_category_required" CHECK ("kind" = 'goal' OR "category_id" IS NOT NULL);

-- 5) Índices de leitura por tipo
DROP INDEX "wishes_user_id_created_at_idx";
CREATE INDEX "list_items_user_id_kind_created_at_idx" ON "list_items"("user_id", "kind", "created_at");
DROP INDEX "couple_wishes_couple_id_created_at_idx";
CREATE INDEX "couple_list_items_couple_id_kind_created_at_idx" ON "couple_list_items"("couple_id", "kind", "created_at");

-- 6) Origem dos gastos. O tipo do item por seção passa a ser conferido nas actions (research R3)
ALTER TABLE "expenses" RENAME COLUMN "wish_id" TO "list_item_id";
ALTER TABLE "expenses" RENAME CONSTRAINT "expenses_wish_id_fkey" TO "expenses_list_item_id_fkey";
ALTER INDEX "expenses_user_month_wish_key" RENAME TO "expenses_user_month_list_item_key";
ALTER TABLE "expenses" DROP CONSTRAINT "expenses_wish_only_free";

ALTER TABLE "couple_expenses" RENAME COLUMN "couple_wish_id" TO "couple_list_item_id";
ALTER TABLE "couple_expenses" RENAME CONSTRAINT "couple_expenses_couple_wish_id_fkey" TO "couple_expenses_couple_list_item_id_fkey";
ALTER INDEX "couple_expenses_planning_wish_key" RENAME TO "couple_expenses_planning_list_item_key";
ALTER TABLE "couple_expenses" DROP CONSTRAINT "couple_expenses_wish_only_free";

-- 7) Origem e "Total" das metas
ALTER TABLE "goals" ADD COLUMN "list_item_id" UUID, ADD COLUMN "list_item_total" DECIMAL(12,2);
ALTER TABLE "goals" ADD CONSTRAINT "goals_list_item_id_fkey" FOREIGN KEY ("list_item_id") REFERENCES "list_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "goals" ADD CONSTRAINT "goals_list_item_total_check" CHECK ("list_item_total" IS NULL OR ("list_item_total" > 0 AND "list_item_total" <= 999999999.99));
CREATE UNIQUE INDEX "goals_user_month_list_item_key" ON "goals"("user_id", "month", "list_item_id") WHERE "list_item_id" IS NOT NULL;

ALTER TABLE "couple_goals" ADD COLUMN "couple_list_item_id" UUID, ADD COLUMN "list_item_total" DECIMAL(12,2);
ALTER TABLE "couple_goals" ADD CONSTRAINT "couple_goals_couple_list_item_id_fkey" FOREIGN KEY ("couple_list_item_id") REFERENCES "couple_list_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "couple_goals" ADD CONSTRAINT "couple_goals_list_item_total_check" CHECK ("list_item_total" IS NULL OR ("list_item_total" > 0 AND "list_item_total" <= 999999999.99));
CREATE UNIQUE INDEX "couple_goals_planning_list_item_key" ON "couple_goals"("couple_planning_id", "couple_list_item_id") WHERE "couple_list_item_id" IS NOT NULL;
