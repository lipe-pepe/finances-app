"use client";
// Client Component: formulário com estado (React Hook Form), opções e slider controlados pelo
// teclado e pelo ponteiro, envio para a Server Action e aviso (toast) no navegador.

import { cn } from "cn";
import { useId } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { saveCoupleSplit } from "@/features/couple-settings/actions";
import type { CoupleSplitPerson } from "@/features/couple-settings/queries";
import { COUPLE_SPLIT_MODES, coupleSplitSchema } from "@/features/couple-settings/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import type { CoupleSplitMode } from "@/lib/couple-split-rule";
import { USER_COLOR_BG_CLASSES } from "@/lib/user-color";

type CoupleSplitFormProps = {
  /** [esquerda = quem convidou, direita = quem aceitou] */
  people: [CoupleSplitPerson, CoupleSplitPerson];
  initialMode: CoupleSplitMode;
  /** Porcentagem da pessoa da esquerda no slider */
  initialLeftPercent: number;
};

type FormValues = { mode: CoupleSplitMode; leftPercent: number };

/**
 * Divisão do casal (feature 020, FR-017 a FR-021; contracts/ui.md): Meio a meio, Proporcional ou
 * Personalizado. No personalizado aparece um slider com as cores das duas pessoas e, acima dele, o
 * primeiro nome e a porcentagem de cada uma (a cor nunca aparece sozinha). Só vale ao salvar.
 */
export function CoupleSplitForm({ people, initialMode, initialLeftPercent }: CoupleSplitFormProps) {
  const { t } = useI18n();
  const { show } = useToast();
  const baseId = useId();
  const [left, right] = people;

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useForm<FormValues>({ defaultValues: { mode: initialMode, leftPercent: initialLeftPercent } });
  const mode = useWatch({ control, name: "mode" });
  const leftPercent = useWatch({ control, name: "leftPercent" });
  const rightPercent = 100 - leftPercent;

  const onSubmit = handleSubmit(async (values) => {
    const input = values.mode === "custom" ? { mode: values.mode, leftPercent: values.leftPercent } : { mode: values.mode };
    // A validação do cliente é só conveniência; o servidor repete com o mesmo schema
    if (!coupleSplitSchema.safeParse(input).success) {
      show(t("coupleSettings.split.failed"));
      return;
    }
    try {
      const result = await saveCoupleSplit(input);
      if (!result.ok) {
        show(t("coupleSettings.split.failed"));
        return;
      }
      reset(values);
      show(t("coupleSettings.split.saved"));
    } catch {
      show(t("coupleSettings.split.failed"));
    }
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 text-lg font-semibold">{t("coupleSettings.split.title")}</legend>
        <p className="text-sm text-muted-foreground">{t("coupleSettings.split.description")}</p>
        <Controller
          control={control}
          name="mode"
          render={({ field }) => (
            <RadioGroup value={field.value} onValueChange={(value) => field.onChange(value as CoupleSplitMode)}>
              {COUPLE_SPLIT_MODES.map((option) => {
                const itemId = `${baseId}-${option}`;
                const descriptionId = `${itemId}-description`;
                return (
                  <label
                    key={option}
                    htmlFor={itemId}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-muted",
                      field.value === option && "border-primary-edge bg-muted",
                    )}
                  >
                    <RadioGroupItem id={itemId} value={option} aria-describedby={descriptionId} className="mt-0.5" />
                    <span className="flex flex-col gap-1">
                      <span className="font-semibold">{t(`coupleSettings.split.modes.${option}.label`)}</span>
                      <span id={descriptionId} className="text-sm text-muted-foreground">
                        {t(`coupleSettings.split.modes.${option}.description`)}
                      </span>
                    </span>
                  </label>
                );
              })}
            </RadioGroup>
          )}
        />
      </fieldset>

      {mode === "custom" && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4 text-sm font-semibold">
            <PersonPercent person={left} percent={leftPercent} />
            <PersonPercent person={right} percent={rightPercent} />
          </div>
          <div className="relative">
            {/* Faixas sob o trilho: cada lado na cor da pessoa; a largura é um dado (porcentagem) */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-1/2 flex h-2 -translate-y-1/2 overflow-hidden rounded-full"
            >
              <div className={USER_COLOR_BG_CLASSES[left.color]} style={{ width: `${leftPercent}%` }} />
              <div className={cn("flex-1", USER_COLOR_BG_CLASSES[right.color])} />
            </div>
            <Controller
              control={control}
              name="leftPercent"
              render={({ field }) => (
                <Slider
                  min={0}
                  max={100}
                  step={1}
                  value={[field.value]}
                  onValueChange={([value]) => field.onChange(value)}
                  className="py-3 [&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-track]]:bg-transparent"
                  aria-label={t("coupleSettings.split.sliderLabel")}
                  thumbValueTexts={[
                    t("coupleSettings.split.sliderValue", {
                      first: left.firstName,
                      firstPercent: field.value,
                      second: right.firstName,
                      secondPercent: 100 - field.value,
                    }),
                  ]}
                />
              )}
            />
          </div>
        </div>
      )}

      <Button type="submit" className="min-h-11 self-start" disabled={!isDirty || isSubmitting}>
        {isSubmitting ? t("coupleSettings.split.saving") : t("coupleSettings.split.save")}
      </Button>
    </form>
  );
}

function PersonPercent({ person, percent }: { person: CoupleSplitPerson; percent: number }) {
  const { t } = useI18n();
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", USER_COLOR_BG_CLASSES[person.color])} />
      <span className="truncate">{t("coupleSettings.split.personPercent", { name: person.firstName, percent })}</span>
    </span>
  );
}
