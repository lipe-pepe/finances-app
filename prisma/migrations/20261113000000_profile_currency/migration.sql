-- CreateEnum
CREATE TYPE "currency" AS ENUM ('BRL', 'USD', 'CAD', 'GBP', 'EUR');

-- AlterTable
-- O DEFAULT 'BRL' dá às contas existentes a moeda padrão (feature 008, FR-014). A coluna é
-- coberta pelas políticas RLS já existentes em "profiles" (profiles_*_own).
ALTER TABLE "profiles" ADD COLUMN     "currency" "currency" NOT NULL DEFAULT 'BRL';
