"use client";
// Client Component: guarda a mensagem do aviso rápido e o temporizador que o fecha sozinho.

import { X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/i18n-provider";

const TOAST_DURATION_MS = 4000;

type ToastApi = { show: (message: string) => void };

const ToastContext = createContext<ToastApi | null>(null);

/**
 * Aviso rápido da plataforma (feature 011, research R7): uma mensagem por vez, anunciada a leitores
 * de tela, que some em 4 s ou no botão de fechar. Fica acima do botão fixo do celular.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const show = useCallback(
    (next: string) => {
      clear();
      setMessage(next);
      timer.current = setTimeout(() => setMessage(null), TOAST_DURATION_MS);
    },
    [clear],
  );

  useEffect(() => clear, [clear]);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center px-4 tablet:bottom-6"
      >
        {message && (
          <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border bg-card py-2 pr-1 pl-4 text-sm font-medium text-card-foreground shadow-lg">
            <span>{message}</span>
            <button
              type="button"
              aria-label={t("common.close")}
              onClick={() => {
                clear();
                setMessage(null);
              }}
              className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/** Mostra um aviso rápido. Precisa estar dentro do ToastProvider (layout raiz). */
export function useToast(): ToastApi {
  const value = useContext(ToastContext);
  if (!value) {
    throw new Error("useToast precisa estar dentro de um ToastProvider.");
  }
  return value;
}
