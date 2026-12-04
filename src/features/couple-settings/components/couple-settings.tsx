import { Card } from "@/components/ui/card";
import { CoupleSplitForm } from "@/features/couple-settings/components/couple-split-form";
import type { CoupleSettingsView } from "@/features/couple-settings/queries";

type CoupleSettingsProps = {
  /** Dados da seção; null sem parceiro */
  settings: CoupleSettingsView | null;
};

/**
 * Seção Casal das Configurações (feature 020): sem parceiro, o convite (FR-008); com parceiro, a
 * parceria e a "Divisão do casal" (FR-010 a FR-017).
 */
export function CoupleSettings({ settings }: CoupleSettingsProps) {
  if (!settings) return null;
  return (
    <Card className="p-6">
      <CoupleSplitForm
        people={settings.people}
        initialMode={settings.rule.mode}
        initialLeftPercent={settings.initialLeftPercent}
      />
    </Card>
  );
}
