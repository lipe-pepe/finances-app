"use client";
// Client Component: guarda se a senha está visível (estado local do botão do olho).

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/i18n-provider";

type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type">;

/**
 * Campo de senha com um botão dentro dele que mostra e esconde o texto (feature 018, FR-011 a
 * FR-014). Começa escondida e o estado não é guardado. O nome acessível do botão muda com a ação
 * ("Mostrar senha" / "Ocultar senha"), por isso não usa aria-pressed. O `ref` (do `register` do
 * React Hook Form) chega ao `<input>` pelas props.
 */
export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={className ? `pr-12 ${className}` : "pr-12"} />
      <button
        type="button"
        aria-label={visible ? t("auth.hidePassword") : t("auth.showPassword")}
        onClick={() => setVisible((current) => !current)}
        className="absolute inset-y-0 right-0 inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Icon aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
