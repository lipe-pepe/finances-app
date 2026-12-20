"use client";
// Client Component: interruptor com estado que salva sozinho pela Server Action ao trocar (feature
// 026, FR-020), com React Hook Form (Princípio IV).

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useToast } from "@/components/toast";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { updateClosingEmailsPreference } from "@/features/closing-emails/actions";
import {
  closingEmailsPreferenceSchema,
  type ClosingEmailsPreferenceInput,
} from "@/features/closing-emails/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { runAction } from "@/lib/handle-action-result";

type ClosingEmailsToggleProps = {
  /** Preferência salva (vinda do servidor) */
  enabled: boolean;
};

/** Interruptor "Receber emails de fechamento do mês", que vale para os dois emails (FR-020). */
export function ClosingEmailsToggle({ enabled }: ClosingEmailsToggleProps) {
  const router = useRouter();
  const { t } = useI18n();
  const { show } = useToast();
  const fieldId = useId();
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const { control, handleSubmit, reset, formState } = useForm<ClosingEmailsPreferenceInput>({
    resolver: zodResolver(closingEmailsPreferenceSchema, undefined, { raw: true }),
    defaultValues: { enabled },
  });

  async function save(values: ClosingEmailsPreferenceInput) {
    setErrorKey(null);
    const outcome = await runAction(() => updateClosingEmailsPreference(values), {
      router,
      onSuccess: () => show(t("settings.emails.saved")),
    });
    // Em qualquer falha o interruptor volta ao valor salvo
    if (!outcome.ok) {
      reset({ enabled });
      setErrorKey(outcome.messageKey ?? "errors.generic");
    } else {
      reset(values);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={fieldId} className="min-h-11 flex-1 items-center text-base">
          {t("settings.emails.toggleLabel")}
        </Label>
        <Controller
          control={control}
          name="enabled"
          render={({ field }) => (
            <Switch
              id={fieldId}
              checked={field.value}
              disabled={formState.isSubmitting}
              aria-describedby={`${fieldId}-help`}
              onCheckedChange={(checked) => {
                field.onChange(checked);
                void handleSubmit(save)();
              }}
            />
          )}
        />
      </div>
      <p id={`${fieldId}-help`} className="text-sm text-muted-foreground">
        {t("settings.emails.description")}
      </p>
      {errorKey && (
        <p role="alert" className="text-sm text-destructive">
          {t(errorKey)}
        </p>
      )}
    </div>
  );
}
