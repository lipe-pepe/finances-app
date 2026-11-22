"use client";
// Client Component: os sliders são arrastáveis e atualizam a tela em tempo real; o valor vai para o
// formulário da etapa e só é salvo no botão Salvar (feature 015, FR-006 e FR-008).

import { AllocationProvider } from "@/features/allocation/components/allocation-provider";
import { AllocationSlider } from "@/features/allocation/components/allocation-slider";
import { PresentSplitSlider } from "@/features/allocation/components/present-split-slider";

/** Os campos de divisão que o formulário da Receita guarda. */
export type AllocationFormValues = { presentPercentage: number; freePercentage: number };

type PersonalAllocationFieldsProps = {
  /** Receita total que a tela mostra agora (muda com os ganhos), para os valores em dinheiro */
  revenueCents: number;
  initialPresentPercentage: number;
  initialFreePercentage: number;
  /** Liga os sliders ao formulário da etapa: quem chama grava os dois campos (React Hook Form) */
  onChange: (values: AllocationFormValues) => void;
};

/**
 * Os dois sliders da página Planejamento (divisão da receita e do Momento Presente) em modo
 * controlado: nada é gravado até o Salvar; quem chama guarda os valores no formulário com
 * `shouldDirty`, o que dispara o alerta de dados não salvos.
 */
export function PersonalAllocationFields({
  revenueCents,
  initialPresentPercentage,
  initialFreePercentage,
  onChange,
}: PersonalAllocationFieldsProps) {
  return (
    <AllocationProvider
      initialEssentialPercentage={initialPresentPercentage}
      initialFreePercentage={initialFreePercentage}
      autoSave={false}
      onChange={onChange}
    >
      <div className="flex flex-col gap-6">
        <AllocationSlider revenueCents={revenueCents} />
        <PresentSplitSlider revenueCents={revenueCents} />
      </div>
    </AllocationProvider>
  );
}
