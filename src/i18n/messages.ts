import type { Translator } from "@/i18n/translator";
import { MAX_AMOUNT_CENTS } from "@/lib/money";
import { NAME_MAX_LENGTH } from "@/lib/validation";
import { PROFILE_NAME_MAX_LENGTH } from "@/features/profile/schemas";
import { LIST_ITEM_URL_MAX_LENGTH } from "@/features/lists/schemas";

// Tradução das mensagens de validação e erro que trafegam como chaves (feature 008, R7). Os
// valores dos placeholders são definidos aqui, no idioma e na moeda de quem vê a mensagem.

type MessageTranslator = Pick<Translator, "t" | "formatMoney">;

function messageValues(key: string, i18n: MessageTranslator) {
  switch (key) {
    case "validation.nameMaxLength":
      return { max: NAME_MAX_LENGTH };
    case "validation.maxLength":
      return { max: PROFILE_NAME_MAX_LENGTH };
    case "lists.errors.urlTooLong":
      return { max: LIST_ITEM_URL_MAX_LENGTH };
    case "validation.amountMax":
      return { max: i18n.formatMoney(MAX_AMOUNT_CENTS) };
    default:
      return undefined;
  }
}

/** Texto de uma mensagem-chave (ex.: "validation.amountMax" → "O valor máximo é R$ …"). */
export function translateMessage(i18n: MessageTranslator, key: string): string {
  return i18n.t(key, messageValues(key, i18n));
}
