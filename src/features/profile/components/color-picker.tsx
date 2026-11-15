import { Check } from "lucide-react";
import { useId } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { FormFieldError } from "@/components/form-field-error";
import { useI18n } from "@/i18n/i18n-provider";
import { USER_COLORS, USER_COLOR_BG_CLASSES, type UserColor } from "@/lib/user-color";

// Sem "use client" próprio: só é usado dentro de Client Components (ProfileEditor e
// InviteConfirmation), que já fornecem o contexto de i18n e o React Hook Form.

type ColorPickerProps = {
  /** Retorno de `register("color")` do React Hook Form */
  register: UseFormRegisterReturn;
  /** Cor do parceiro (ou de quem convidou): aparece desabilitada com o texto "Cor de {nome}" */
  unavailable?: { color: UserColor; label: string };
  /** Chave da mensagem de erro do campo */
  errorMessage?: string;
};

/**
 * Seletor de cor (feature 013, FR-002 a FR-005): 11 rádios nativos na ordem do espectro, cada um
 * com amostra e nome escrito. A opção marcada mostra um check; a cor nunca aparece sozinha.
 */
export function ColorPicker({ register, unavailable, errorMessage }: ColorPickerProps) {
  const { t } = useI18n();
  const errorId = useId();
  return (
    <fieldset className="flex min-w-0 flex-col gap-2" aria-describedby={errorMessage ? errorId : undefined}>
      <legend className="mb-1 text-sm font-medium">{t("profile.color.label")}</legend>
      <div className="flex flex-wrap gap-2">
        {USER_COLORS.map((color) => {
          const isUnavailable = unavailable?.color === color;
          return (
            <label
              key={color}
              className="relative flex min-h-11 min-w-11 cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 text-sm has-[:checked]:border-primary has-[:checked]:ring-2 has-[:checked]:ring-ring has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <input type="radio" value={color} disabled={isUnavailable} className="peer sr-only" {...register} />
              <span aria-hidden="true" className={`size-5 shrink-0 rounded-full ${USER_COLOR_BG_CLASSES[color]}`} />
              <span className="flex flex-col leading-tight">
                <span>{t(`profile.color.names.${color}`)}</span>
                {isUnavailable && <span className="text-xs text-muted-foreground">{unavailable.label}</span>}
              </span>
              <Check aria-hidden="true" className="hidden size-4 text-primary peer-checked:block" />
            </label>
          );
        })}
      </div>
      <FormFieldError id={errorId} message={errorMessage} />
    </fieldset>
  );
}
