-- Casal e convite de parceiro (feature 011).

-- CreateEnum
CREATE TYPE "partner_invite_status" AS ENUM ('pending', 'accepted', 'replaced');

-- CreateTable
CREATE TABLE "couples" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "couples_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "couple_members" (
    "user_id" UUID NOT NULL,
    "couple_id" UUID NOT NULL,
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "couple_members_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "partner_invites" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "inviter_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "status" "partner_invite_status" NOT NULL DEFAULT 'pending',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accepted_by" UUID,
    "accepted_at" TIMESTAMPTZ(6),

    CONSTRAINT "partner_invites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "couple_members_couple_id_idx" ON "couple_members"("couple_id");
CREATE UNIQUE INDEX "partner_invites_token_hash_key" ON "partner_invites"("token_hash");
CREATE INDEX "partner_invites_inviter_id_idx" ON "partner_invites"("inviter_id");

-- AddForeignKey
ALTER TABLE "couple_members" ADD CONSTRAINT "couple_members_couple_id_fkey" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ===========================================================================================
-- SQL manual (Princípio V): o que o schema do Prisma não expressa.
-- ===========================================================================================

-- Usuários do Supabase Auth (o schema auth só é referenciado, nunca alterado)
ALTER TABLE "couple_members" ADD CONSTRAINT "couple_members_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES auth.users("id") ON DELETE CASCADE;
ALTER TABLE "partner_invites" ADD CONSTRAINT "partner_invites_inviter_id_fkey"
  FOREIGN KEY ("inviter_id") REFERENCES auth.users("id") ON DELETE CASCADE;
ALTER TABLE "partner_invites" ADD CONSTRAINT "partner_invites_accepted_by_fkey"
  FOREIGN KEY ("accepted_by") REFERENCES auth.users("id") ON DELETE SET NULL;

-- No máximo um convite pendente por usuário (FR-006)
CREATE UNIQUE INDEX "partner_invites_one_pending_per_inviter"
  ON "partner_invites"("inviter_id") WHERE "status" = 'pending';

-- Casal do usuário logado. SECURITY DEFINER evita a recursão de uma política de couple_members
-- que consultasse a própria tabela; devolve só o casal de quem chama.
CREATE OR REPLACE FUNCTION public.my_couple_id() RETURNS uuid
  LANGUAGE sql STABLE SECURITY DEFINER
  SET search_path = ''
  AS $$ SELECT couple_id FROM public.couple_members WHERE user_id = auth.uid() $$;

REVOKE ALL ON FUNCTION public.my_couple_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_couple_id() TO authenticated;

-- RLS: só leitura para os membros; escrita apenas pelo servidor (Prisma), nas Server Actions
ALTER TABLE "couples" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "couple_members" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "partner_invites" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "couples_select_member" ON "couples" FOR SELECT TO authenticated
  USING ("id" = public.my_couple_id());
CREATE POLICY "couple_members_select_same_couple" ON "couple_members" FOR SELECT TO authenticated
  USING ("couple_id" = public.my_couple_id());
CREATE POLICY "partner_invites_select_own" ON "partner_invites" FOR SELECT TO authenticated
  USING ("inviter_id" = auth.uid());

-- O parceiro vê o perfil (nome e foto) do outro membro do casal (FR-012)
CREATE POLICY "profiles_select_partner" ON "profiles" FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.couple_members m
    WHERE m.user_id = "profiles"."user_id" AND m.couple_id = public.my_couple_id()
  ));

-- ...e a foto dele no bucket privado "avatars" (a pasta é o user_id do dono)
DROP POLICY IF EXISTS "avatars_select_partner" ON storage.objects;
CREATE POLICY "avatars_select_partner" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'avatars'
    AND EXISTS (
      SELECT 1 FROM public.couple_members m
      WHERE m.user_id::text = (storage.foldername(name))[1]
        AND m.couple_id = public.my_couple_id()
    )
  );
