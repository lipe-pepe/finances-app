"use client";
// Hook de cliente: guarda o vínculo do formulário de nova meta e aplica o preenchimento do seletor.

import { useEffect, useRef, useState } from "react";
import type { GoalLink, GoalPrefill } from "@/features/lists/components/goal-link-chip";

/**
 * A cada `token` novo, guarda o vínculo e chama `apply` (que usa `reset`/`setFocus` do React Hook
 * Form). O vínculo não é um campo do formulário.
 */
export function useGoalPrefill(prefill: GoalPrefill | undefined, apply: (value: GoalPrefill) => void) {
  const [link, setLink] = useState<GoalLink | null>(null);
  const [seenToken, setSeenToken] = useState<number | undefined>(undefined);
  // Ajuste de estado durante o render: o token novo troca o vínculo
  if (prefill && prefill.token !== seenToken) {
    setSeenToken(prefill.token);
    setLink(prefill.listItem);
  }

  // A função fica numa ref: ela é nova a cada render e só deve rodar quando o token muda
  const applyRef = useRef({ apply, prefill });
  useEffect(() => {
    applyRef.current = { apply, prefill };
  });
  const token = prefill?.token;
  useEffect(() => {
    const current = applyRef.current;
    if (current.prefill) current.apply(current.prefill);
  }, [token]);

  return { link, clearLink: () => setLink(null) };
}
