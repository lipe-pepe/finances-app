"use client";
// Client Component: máscara durante a digitação e abertura do calendário nativo (showPicker), que
// dependem de eventos e de APIs do navegador.

import { CalendarDays } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/i18n-provider";
import { dateInputPattern, formatDateInput, maskDateInput, parseDateInput } from "@/lib/date-input";

type DateFieldProps = {
  id: string;
  /** Texto exibido, no formato do idioma (ex.: 05/12/2026 em português) */
  value: string;
  onChange: (text: string) => void;
  onBlur?: () => void;
  /** Primeiro e último dia aceitos no calendário (ISO) */
  min?: string;
  max?: string;
  invalid?: boolean;
  describedBy?: string;
};

/**
 * Campo de data no formato do idioma do app (feature 022, US5, FR-008): texto com máscara e um botão
 * que abre o calendário do navegador. O campo nativo fica escondido e só serve ao calendário.
 */
export function DateField({ id, value, onChange, onBlur, min, max, invalid, describedBy }: DateFieldProps) {
  const { t, locale } = useI18n();
  const nativeRef = useRef<HTMLInputElement>(null);

  function openPicker() {
    const native = nativeRef.current;
    if (!native) return;
    // O calendário abre já no dia digitado, quando válido
    native.value = parseDateInput(value, locale) ?? "";
    try {
      native.showPicker();
    } catch {
      // Navegador sem showPicker: o texto continua funcionando
    }
  }

  return (
    <div className="relative flex items-center">
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        placeholder={dateInputPattern(locale)}
        value={value}
        onChange={(event) => onChange(maskDateInput(event.target.value))}
        onBlur={onBlur}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className="pr-12"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t("control.datePicker")}
        onClick={openPicker}
        className="absolute right-0 size-11 text-muted-foreground"
      >
        <CalendarDays aria-hidden="true" />
      </Button>
      <input
        ref={nativeRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        min={min}
        max={max}
        onChange={(event) => onChange(formatDateInput(event.target.value, locale))}
        // Posicionado junto ao botão, para o calendário abrir perto dele
        className="sr-only right-0 bottom-0"
      />
    </div>
  );
}
