"use client";
// Client Component: guarda a porcentagem do slider em tempo real e a compartilha com os
// valores planejados e alertas, sem ida ao servidor a cada movimento (FR-016a).

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  rescaleParts,
  toPartPercentages,
  type PartPercentages,
} from "@/lib/present-parts";

export type AllocationSaveStatus = "idle" | "saving" | "saved" | "error";

/** Valores da divisão que o fluxo individual guarda no formulário da etapa (feature 015). */
export type AllocationValues = { presentPercentage: number; freePercentage: number };

type AllocationContextValue = {
  essentialPercentage: number;
  /** Muda o Momento Presente e reajusta as partes na proporção, em tempo real (feature 006) */
  setEssentialPercentage: (value: number) => void;
  saveStatus: AllocationSaveStatus;
  setSaveStatus: (status: AllocationSaveStatus) => void;
  /** Partes do Momento Presente (somam essentialPercentage) */
  parts: PartPercentages;
  setParts: (parts: PartPercentages) => void;
  splitSaveStatus: AllocationSaveStatus;
  setSplitSaveStatus: (status: AllocationSaveStatus) => void;
  /** Os sliders salvam ao soltar? Falso no fluxo individual, que salva no botão (feature 015) */
  autoSave: boolean;
};

const AllocationContext = createContext<AllocationContextValue | null>(null);

type AllocationProviderProps = {
  initialEssentialPercentage: number;
  initialFreePercentage?: number;
  /**
   * Salva ao soltar o slider (padrão, página Planejamento). Com `false`, os sliders só mudam a
   * tela e avisam `onChange`; quem salva é o botão da etapa (feature 015, FR-006).
   */
  autoSave?: boolean;
  /** Avisado a cada mudança feita pelos sliders, com a divisão resultante (feature 015) */
  onChange?: (values: AllocationValues) => void;
  children: ReactNode;
};

export function AllocationProvider({
  initialEssentialPercentage,
  initialFreePercentage = 0,
  autoSave = true,
  onChange,
  children,
}: AllocationProviderProps) {
  // Os valores do servidor são lidos só na montagem; depois o cliente é a fonte de verdade
  const [essentialPercentage, setEssentialPercentageState] = useState(initialEssentialPercentage);
  const [parts, setPartsState] = useState(() =>
    toPartPercentages(initialEssentialPercentage, initialFreePercentage),
  );
  // O aviso sempre usa a função mais recente, sem recriar os setters
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const [saveStatus, setSaveStatus] = useState<AllocationSaveStatus>("idle");
  const [splitSaveStatus, setSplitSaveStatus] = useState<AllocationSaveStatus>("idle");

  const setEssentialPercentage = useCallback(
    (value: number) => {
      const next = rescaleParts(parts, value);
      setEssentialPercentageState(value);
      setPartsState(next);
      onChangeRef.current?.({ presentPercentage: value, freePercentage: next.free });
    },
    [parts],
  );

  const setParts = useCallback(
    (next: PartPercentages) => {
      setPartsState(next);
      onChangeRef.current?.({ presentPercentage: essentialPercentage, freePercentage: next.free });
    },
    [essentialPercentage],
  );

  const value = useMemo(
    () => ({
      essentialPercentage,
      setEssentialPercentage,
      saveStatus,
      setSaveStatus,
      parts,
      setParts,
      splitSaveStatus,
      setSplitSaveStatus,
      autoSave,
    }),
    [essentialPercentage, setEssentialPercentage, saveStatus, parts, setParts, splitSaveStatus, autoSave],
  );

  return <AllocationContext.Provider value={value}>{children}</AllocationContext.Provider>;
}

export function useAllocation(): AllocationContextValue {
  const context = useContext(AllocationContext);
  if (!context) {
    throw new Error("useAllocation deve ser usado dentro de AllocationProvider.");
  }
  return context;
}
