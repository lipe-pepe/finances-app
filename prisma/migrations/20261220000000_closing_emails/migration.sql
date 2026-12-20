-- Emails de fechamento do mês (feature 026): preferências, envios e o job do Supabase Cron.

-- CreateEnum
CREATE TYPE "closing_email_kind" AS ENUM ('last_day', 'first_day');

-- CreateEnum
CREATE TYPE "closing_email_status" AS ENUM ('pending', 'sent', 'failed');

-- CreateEnum
CREATE TYPE "app_locale" AS ENUM ('pt-BR', 'en-US');

-- CreateTable
CREATE TABLE "email_preferences" (
    "user_id" UUID NOT NULL,
    "closing_emails_enabled" BOOLEAN NOT NULL DEFAULT true,
    "unsubscribe_token" UUID NOT NULL DEFAULT gen_random_uuid(),
    "locale" "app_locale",
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "email_preferences_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "closing_email_deliveries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "kind" "closing_email_kind" NOT NULL,
    "month" DATE NOT NULL,
    "view" "closing_view" NOT NULL,
    "status" "closing_email_status" NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "provider_message_id" TEXT,
    "sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "closing_email_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "email_preferences_unsubscribe_token_key" ON "email_preferences"("unsubscribe_token");

-- CreateIndex
CREATE INDEX "closing_email_deliveries_kind_month_status_idx" ON "closing_email_deliveries"("kind", "month", "status");

-- CreateIndex
CREATE UNIQUE INDEX "closing_email_deliveries_user_id_kind_month_key" ON "closing_email_deliveries"("user_id", "kind", "month");


-- ===========================================================================================
-- SQL manual (Princípio V): o que o schema do Prisma não expressa.
-- ===========================================================================================

-- FKs dos usuários para o Supabase Auth (o schema auth não é do projeto)
ALTER TABLE "email_preferences" ADD CONSTRAINT "email_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES auth.users("id") ON DELETE CASCADE;
ALTER TABLE "closing_email_deliveries" ADD CONSTRAINT "closing_email_deliveries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES auth.users("id") ON DELETE CASCADE;

-- RLS: cada pessoa lê só a própria preferência. Os envios não têm política para `authenticated`:
-- só o servidor (Prisma) lê e grava neles. Toda escrita passa pelo servidor.
ALTER TABLE "email_preferences" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "email_preferences_select_own" ON "email_preferences" FOR SELECT TO authenticated
  USING ("user_id" = auth.uid());

ALTER TABLE "closing_email_deliveries" ENABLE ROW LEVEL SECURITY;

-- Extensões do agendamento (IF NOT EXISTS: o banco local de testes também as aceita)
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Chama a rota do app que envia os emails de fechamento. A URL e o segredo ficam no Supabase Vault
-- (`closing_emails_url` e `closing_emails_secret`); sem os dois (ex.: banco local de testes), não faz
-- nada, e assim a migração é igual em todos os ambientes (research R3).
CREATE OR REPLACE FUNCTION public.trigger_closing_emails() RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  target_url text;
  cron_secret text;
BEGIN
  SELECT decrypted_secret INTO target_url
    FROM vault.decrypted_secrets WHERE name = 'closing_emails_url' LIMIT 1;
  SELECT decrypted_secret INTO cron_secret
    FROM vault.decrypted_secrets WHERE name = 'closing_emails_secret' LIMIT 1;

  IF target_url IS NULL OR cron_secret IS NULL THEN
    RETURN;
  END IF;

  PERFORM net.http_post(
    url := target_url,
    body := '{}'::jsonb,
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || cron_secret,
      'Content-Type', 'application/json'
    )
  );
END;
$$;

-- Só o dono do banco chama a função (o job do cron roda com ele)
REVOKE ALL ON FUNCTION public.trigger_closing_emails() FROM PUBLIC;

-- Agenda de hora em hora das 9h às 18h de Brasília: 12h–21h UTC (o Brasil não tem horário de verão
-- desde 2019). A rota decide pelo dia se algum email sai; a das 9h faz o envio principal e as
-- seguintes são as novas tentativas. Idempotente: desagenda antes se o job já existir.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'closing-emails') THEN
    PERFORM cron.unschedule('closing-emails');
  END IF;
  PERFORM cron.schedule('closing-emails', '0 12-21 * * *', 'select public.trigger_closing_emails()');
END;
$$;
