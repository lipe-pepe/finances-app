"use client";
// Client Component: campo controlado do React Hook Form (Select do Radix), interativo no navegador.

import { cn } from "cn";
import { useId } from "react";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { FormFieldError } from "@/components/form-field-error";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PART_DOT_CLASSES } from "@/features/planning/components/part-colors";
import { useI18n } from "@/i18n/i18n-provider";
import { partName } from "@/lib/part-labels";
import { PRESENT_PARTS } from "@/lib/present-parts";

type PartSelectProps<TValues extends FieldValues> = {
  control: Control<TValues>;
  name: Path<TValues>;
  error?: string;
};

/**
 * Parte do gasto realizado num select (feature 009, FR-015), no Controle e na Home: cada opção tem
 * o ponto de cor e o nome da parte (nunca só a cor).
 */
export function PartSelect<TValues extends FieldValues>({
  control,
  name,
  error,
}: PartSelectProps<TValues>) {
  const i18n = useI18n();
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{i18n.t("parts.field")}</Label>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger
              id={id}
              onBlur={field.onBlur}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className="min-h-11 w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRESENT_PARTS.map((part) => (
                <SelectItem key={part} value={part} className="min-h-11">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn("size-2.5 shrink-0 rounded-full", PART_DOT_CLASSES[part])}
                    />
                    {partName(i18n, part)}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      <FormFieldError id={errorId} message={error} />
    </div>
  );
}
