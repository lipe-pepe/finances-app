"use server";

import { revalidatePath } from "next/cache";
import { setClosingEmailsEnabled } from "@/features/closing-emails/preferences";
import {
  closingEmailsPreferenceSchema,
  type ClosingEmailsPreferenceInput,
} from "@/features/closing-emails/schemas";
import { ok, validationError, type ActionResult } from "@/lib/action-result";
import { SETTINGS_ROUTE } from "@/lib/app-routes";
import { authenticatedAction } from "@/lib/server-action";

/**
 * Liga ou desliga os emails de fechamento do mês da pessoa logada (Configurações › Perfil, FR-020).
 * Só a própria preferência: o usuário vem da sessão, nunca da entrada (FR-021).
 */
export async function updateClosingEmailsPreference(
  input: ClosingEmailsPreferenceInput,
): Promise<ActionResult> {
  return authenticatedAction(async (userId) => {
    const parsed = closingEmailsPreferenceSchema.safeParse(input);
    if (!parsed.success) {
      return validationError(parsed.error);
    }
    await setClosingEmailsEnabled(userId, parsed.data.enabled);
    revalidatePath(SETTINGS_ROUTE, "layout");
    return ok();
  });
}
