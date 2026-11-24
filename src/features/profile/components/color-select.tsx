import { useId } from "react";
import { FormFieldError } from "@/components/form-field-error";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/i18n/i18n-provider";
import { USER_COLORS, USER_COLOR_BG_CLASSES, type UserColor } from "@/lib/user-color";

// Sem "use client" próprio: só é usado dentro de Client Components (ProfileEditor e
// InviteConfirmation), que já fornecem o contexto de i18n e o React Hook Form (via Controller).

type ColorSelectProps = {
  value: UserColor | undefined;
  onChange: (color: UserColor) => void;
  onBlur?: () => void;
  /** Cor do parceiro (ou de quem convidou): aparece desabilitada com o texto "Cor de {nome}" */
  unavailable?: { color: UserColor; label: string };
  /** Chave da mensagem de erro do campo */
  errorMessage?: string;
};

function Swatch({ color }: { color: UserColor }) {
  return <span aria-hidden="true" className={`size-5 shrink-0 rounded-full ${USER_COLOR_BG_CLASSES[color]}`} />;
}

/**
 * Seletor de cor em lista (feature 018, FR-015 a FR-019): as 11 cores na ordem do espectro, cada
 * uma com amostra e nome escrito; a cor nunca aparece sozinha. Substitui a grade de rádios.
 */
export function ColorSelect({ value, onChange, onBlur, unavailable, errorMessage }: ColorSelectProps) {
  const { t } = useI18n();
  const triggerId = useId();
  const errorId = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={triggerId}>{t("profile.color.label")}</Label>
      <Select
        value={value}
        onValueChange={(next) => {
          const color = USER_COLORS.find((item) => item === next);
          if (color) onChange(color);
        }}
        onOpenChange={(open) => !open && onBlur?.()}
      >
        <SelectTrigger
          id={triggerId}
          className="w-full"
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={errorMessage ? errorId : undefined}
        >
          <SelectValue placeholder={t("profile.color.placeholder")}>
            {value && (
              <>
                <Swatch color={value} />
                <span>{t(`profile.color.names.${value}`)}</span>
              </>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {USER_COLORS.map((color) => {
            const isUnavailable = unavailable?.color === color;
            return (
              <SelectItem key={color} value={color} disabled={isUnavailable}>
                <Swatch color={color} />
                <span className="flex flex-col leading-tight">
                  <span>{t(`profile.color.names.${color}`)}</span>
                  {isUnavailable && <span className="text-xs text-muted-foreground">{unavailable.label}</span>}
                </span>
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
      <FormFieldError id={errorId} message={errorMessage} />
    </div>
  );
}
