"use server";

import { revalidatePath } from "next/cache";
import { ROOT_LAYOUT_ROUTE } from "@/lib/app-routes";
import { fieldError, ok, validationError, type ActionResult } from "@/lib/action-result";
import { AVATAR_FILE_ERROR, AVATAR_MAX_BYTES, detectAvatarType, type AvatarType } from "@/lib/avatar-file";
import { currencySchema, type Currency } from "@/lib/currency";
import { prisma } from "@/lib/prisma";
import { authenticatedAction } from "@/lib/server-action";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { removeAvatar, uploadAvatar } from "@/features/profile/avatar-storage";
import { getCoupleContext } from "@/features/couple-planning/queries";
import { lockProfilePair } from "@/lib/profile-color-lock";
import { DEFAULT_USER_COLOR } from "@/lib/user-color";
import { profileSchema } from "@/features/profile/schemas";

const COLOR_TAKEN_ERROR = "profile.color.takenByPartner";

/** O parceiro ficou com a cor escolhida entre a checagem rápida e a gravação (corrida). */
class ColorTakenError extends Error {}

/** Lê um campo de texto do FormData (ausente → string vazia). */
function textField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Salva nome, sobrenome, foto e cor do usuário autenticado (specs/005-user-profile/contracts/
 * server-actions.md e specs/013-user-colors/contracts/server-actions.md). Lê apenas `firstName`,
 * `lastName`, `photo`, `removePhoto` e `color`: o email nunca é lido nem gravado (FR-016/017).
 * A cor nunca pode ser igual à do parceiro atual (feature 013, FR-005/006). Ordem das operações e falhas parciais: research.md R5.
 */
export async function updateProfile(formData: FormData): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const parsed = profileSchema.safeParse({
      firstName: textField(formData, "firstName"),
      lastName: textField(formData, "lastName"),
      // Ausente = mantém a cor atual; presente e vazia vira erro de validação
      color: formData.has("color") ? textField(formData, "color") : undefined,
    });
    if (!parsed.success) {
      return validationError(parsed.error);
    }

    // Foto nova: validada pelo tamanho e pelos bytes antes de qualquer gravação (FR-019/020)
    const photo = formData.get("photo");
    let newPhoto: { bytes: Uint8Array; type: AvatarType } | null = null;
    if (photo instanceof File && photo.size > 0) {
      if (photo.size > AVATAR_MAX_BYTES) {
        return fieldError("photo", AVATAR_FILE_ERROR);
      }
      const bytes = new Uint8Array(await photo.arrayBuffer());
      const type = detectAvatarType(bytes);
      if (!type) {
        return fieldError("photo", AVATAR_FILE_ERROR);
      }
      newPhoto = { bytes, type };
    }
    // Parceiro atual, lido pelo casal do usuário autenticado (nunca de um id do cliente)
    const partnerId = parsed.data.color
      ? (await getCoupleContext(userId))?.memberIds.find((id) => id !== userId) ?? null
      : null;
    // Checagem rápida, antes do upload, para não subir uma foto que será descartada; a checagem
    // definitiva, com trava, acontece junto da gravação
    if (partnerId && parsed.data.color) {
      const partner = await prisma.profile.findUnique({ where: { userId: partnerId }, select: { color: true } });
      if ((partner?.color ?? DEFAULT_USER_COLOR) === parsed.data.color) {
        return fieldError("color", COLOR_TAKEN_ERROR);
      }
    }

    // Foto nova e remoção juntas: a foto nova prevalece
    const removePhoto = !newPhoto && textField(formData, "removePhoto") === "true";

    const supabase = await createSupabaseServerClient();
    const current = await prisma.profile.findUnique({
      where: { userId },
      select: { avatarPath: true },
    });
    const previousPath = current?.avatarPath ?? null;

    const uploadedPath = newPhoto
      ? await uploadAvatar(supabase, userId, newPhoto.bytes, newPhoto.type)
      : null;
    const avatarPath = uploadedPath ?? (removePhoto ? null : previousPath);

    try {
      const save = (db: Pick<typeof prisma, "profile">) =>
        db.profile.upsert({
          where: { userId },
          create: { userId, ...parsed.data, avatarPath },
          update: { ...parsed.data, avatarPath },
        });
      if (partnerId && parsed.data.color) {
        // Trava as duas linhas, confere a cor do parceiro e grava na mesma transação (research R2)
        await prisma.$transaction(async (tx) => {
          await lockProfilePair(tx, userId, partnerId);
          const partner = await tx.profile.findUnique({ where: { userId: partnerId }, select: { color: true } });
          if (partner?.color === parsed.data.color) throw new ColorTakenError();
          await save(tx);
        });
      } else {
        await save(prisma);
      }
    } catch (error) {
      // O banco nunca aponta para um arquivo inexistente: desfaz o upload e devolve UNKNOWN
      if (uploadedPath) {
        await removeAvatar(supabase, uploadedPath);
      }
      if (error instanceof ColorTakenError) return fieldError("color", COLOR_TAKEN_ERROR);
      throw error;
    }

    // A foto anterior só é apagada depois que o banco já aponta para a nova (ou para nenhuma)
    if (previousPath && previousPath !== avatarPath) {
      await removeAvatar(supabase, previousPath);
    }

    // O cabeçalho de todas as páginas mostra o perfil: revalida o layout inteiro (FR-021)
    revalidatePath(ROOT_LAYOUT_ROUTE, "layout");
    return ok();
  });
}

/**
 * Troca a moeda de exibição do usuário autenticado (feature 008, contracts/server-actions.md).
 * Só grava a coluna `currency`: nenhum valor registrado é lido ou convertido (FR-018). O perfil é
 * criado se ainda não existir (contas que nunca salvaram o perfil).
 */
export async function updateCurrency(
  currency: unknown,
): Promise<ActionResult<{ currency: Currency }>> {
  return authenticatedAction(async (userId) => {
    const parsed = currencySchema.safeParse(currency);
    if (!parsed.success) {
      return fieldError("currency", "validation.currencyInvalid");
    }

    await prisma.profile.upsert({
      where: { userId },
      create: { userId, currency: parsed.data },
      update: { currency: parsed.data },
    });
    // Todas as telas e o I18nProvider passam a usar a nova moeda
    revalidatePath(ROOT_LAYOUT_ROUTE, "layout");
    return ok({ currency: parsed.data });
  });
}
