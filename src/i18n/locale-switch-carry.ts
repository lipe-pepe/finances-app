import { useEffect, useEffectEvent } from "react";

// Estado de tela que acompanha a troca de idioma (feature 008, FR-003) sem ir para o endereço: a
// parte selecionada no Planejamento e no Controle não fica na URL e volta ao padrão ao recarregar
// (features 006 e 007). Na troca de idioma, os valores atuais vão para o sessionStorage uma única
// vez e a página no novo idioma os recupera ao montar.

const STORAGE_KEY = "locale-switch-carry";

// Valores atuais registrados pelos componentes da página aberta
const currentValues = new Map<string, string>();

/** Guarda os valores atuais para a página que vai abrir no outro idioma. */
export function saveCarryForLocaleSwitch(): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(currentValues)));
  } catch {
    // Sem armazenamento (ex.: modo privado restrito): a página abre com os padrões
  }
}

/** Lê e consome um valor guardado na troca de idioma; sem troca recente, null. */
export function takeCarriedValue(key: string): string | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const values = JSON.parse(raw) as Record<string, unknown>;
    const value = values[key];
    delete values[key];
    if (Object.keys(values).length === 0) {
      sessionStorage.removeItem(STORAGE_KEY);
    } else {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(values));
    }
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

/**
 * Registra o valor atual de `key` para uma eventual troca de idioma e, ao montar, aplica o valor
 * que veio da página no outro idioma (depois da hidratação, para não divergir do servidor).
 */
export function useLocaleSwitchCarry(
  key: string,
  value: string | null,
  apply: (carried: string) => void,
): void {
  const onCarried = useEffectEvent(apply);

  useEffect(() => {
    const carried = takeCarriedValue(key);
    if (carried !== null) onCarried(carried);
    return () => {
      currentValues.delete(key);
    };
  }, [key]);

  useEffect(() => {
    if (value === null) {
      currentValues.delete(key);
    } else {
      currentValues.set(key, value);
    }
  }, [key, value]);
}
