-- Feature 020: Configurações do casal.
-- 1) couples ganha o par de membros (para reativar o casal com as mesmas duas pessoas) e
--    dissolved_at (parceria desfeita sem apagar os dados).
-- 2) couple_split_settings: divisão do casal por mês (equal, proportional, custom).
-- 3) couple_share_snapshots: parte congelada de cada pessoa nos meses anteriores ao fim da parceria.

-- CreateEnum
CREATE TYPE "couple_split_mode" AS ENUM ('equal', 'proportional', 'custom');

-- AlterTable
ALTER TABLE "couples" ADD COLUMN     "dissolved_at" TIMESTAMPTZ(6),
ADD COLUMN     "member_high_id" UUID,
ADD COLUMN     "member_low_id" UUID;

-- CreateTable
CREATE TABLE "couple_split_settings" (
    "couple_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "mode" "couple_split_mode" NOT NULL,
    "custom_user_id" UUID,
    "custom_percent" SMALLINT,
    "updated_by" UUID NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "couple_split_settings_pkey" PRIMARY KEY ("couple_id","month")
);

-- CreateTable
CREATE TABLE "couple_share_snapshots" (
    "user_id" UUID NOT NULL,
    "month" DATE NOT NULL,
    "couple_id" UUID NOT NULL,
    "essentials" DECIMAL(12,2) NOT NULL,
    "free" DECIMAL(12,2) NOT NULL,
    "goals" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "couple_share_snapshots_pkey" PRIMARY KEY ("user_id","month")
);

-- CreateIndex
CREATE INDEX "couple_share_snapshots_couple_id_idx" ON "couple_share_snapshots"("couple_id");

-- CreateIndex
CREATE UNIQUE INDEX "couples_member_low_id_member_high_id_key" ON "couples"("member_low_id", "member_high_id");

-- AddForeignKey
ALTER TABLE "couple_split_settings" ADD CONSTRAINT "couple_split_settings_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couple_share_snapshots" ADD CONSTRAINT "couple_share_snapshots_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Backfill do par: cada casal com exatamente 2 membros recebe o menor e o maior user_id (ordem do
-- tipo uuid, a mesma da comparação das strings minúsculas no servidor)
UPDATE "couples" c
SET "member_low_id" = pair.low_id, "member_high_id" = pair.high_id
FROM (
  SELECT "couple_id",
    (array_agg("user_id" ORDER BY "user_id"))[1] AS low_id,
    (array_agg("user_id" ORDER BY "user_id"))[2] AS high_id
  FROM "couple_members"
  GROUP BY "couple_id"
  HAVING count(*) = 2
) pair
WHERE c."id" = pair."couple_id";

ALTER TABLE "couples" ADD CONSTRAINT "couples_member_pair_order_check"
  CHECK ("member_low_id" < "member_high_id");

-- Divisão: porcentagem de 0 a 100, sempre junto da pessoa dona dela; custom exige a porcentagem
ALTER TABLE "couple_split_settings" ADD CONSTRAINT "couple_split_settings_custom_percent_check"
  CHECK ("custom_percent" BETWEEN 0 AND 100);
ALTER TABLE "couple_split_settings" ADD CONSTRAINT "couple_split_settings_custom_pair_check"
  CHECK (("custom_user_id" IS NULL) = ("custom_percent" IS NULL));
ALTER TABLE "couple_split_settings" ADD CONSTRAINT "couple_split_settings_custom_mode_check"
  CHECK ("mode" <> 'custom' OR "custom_percent" IS NOT NULL);
ALTER TABLE "couple_split_settings" ADD CONSTRAINT "couple_split_settings_month_check"
  CHECK (extract(day FROM "month") = 1);

-- Snapshots: valores não negativos; o dono é um usuário do Supabase Auth
ALTER TABLE "couple_share_snapshots" ADD CONSTRAINT "couple_share_snapshots_amounts_check"
  CHECK ("essentials" >= 0 AND "free" >= 0 AND "goals" >= 0);
ALTER TABLE "couple_share_snapshots" ADD CONSTRAINT "couple_share_snapshots_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES auth.users("id") ON DELETE CASCADE;

-- RLS: só leitura; a escrita passa apenas pelo servidor (Prisma), nas Server Actions.
-- O casal desfeito não tem membros, então my_couple_id() deixa de liberar os dados dele.
ALTER TABLE "couple_split_settings" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "couple_split_settings_select_member" ON "couple_split_settings" FOR SELECT TO authenticated
  USING ("couple_id" = public.my_couple_id());

ALTER TABLE "couple_share_snapshots" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "couple_share_snapshots_select_own" ON "couple_share_snapshots" FOR SELECT TO authenticated
  USING ("user_id" = auth.uid());
