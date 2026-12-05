-- Categoria nos desejos (feature 022, FR-022 e FR-025) e a categoria "Vestuário" (FR-029).
-- Escrita à mão: as colunas nascem nulas, os desejos existentes recebem "Outros" e só depois a
-- coluna vira obrigatória.

-- Categorias usadas abaixo (o seed também as cria; ON CONFLICT mantém a migração idempotente)
INSERT INTO "categories" ("name") VALUES ('Vestuário'), ('Outros') ON CONFLICT ("name") DO NOTHING;

-- AlterTable
ALTER TABLE "wishes" ADD COLUMN "category_id" UUID;

-- AlterTable
ALTER TABLE "couple_wishes" ADD COLUMN "category_id" UUID;

-- Desejos cadastrados antes desta feature ficam em "Outros" (FR-025)
UPDATE "wishes" SET "category_id" = (SELECT "id" FROM "categories" WHERE "name" = 'Outros');
UPDATE "couple_wishes" SET "category_id" = (SELECT "id" FROM "categories" WHERE "name" = 'Outros');

-- A partir daqui todo desejo tem categoria
ALTER TABLE "wishes" ALTER COLUMN "category_id" SET NOT NULL;
ALTER TABLE "couple_wishes" ALTER COLUMN "category_id" SET NOT NULL;

-- AddForeignKey: como nos gastos, uma categoria em uso não pode ser apagada
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couple_wishes" ADD CONSTRAINT "couple_wishes_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
