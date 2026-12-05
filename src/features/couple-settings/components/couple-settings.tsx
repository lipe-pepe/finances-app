import { Card } from "@/components/ui/card";
import { NoPartnerCard } from "@/features/couple/components/no-partner-card";
import { CoupleSplitForm } from "@/features/couple-settings/components/couple-split-form";
import { PartnerCard } from "@/features/couple-settings/components/partner-card";
import type { CoupleSettingsView } from "@/features/couple-settings/queries";
import { getI18n } from "@/i18n/dictionaries";

type CoupleSettingsProps = {
  /** Dados da seção; null sem parceiro */
  settings: CoupleSettingsView | null;
};

/**
 * Seção Casal das Configurações (feature 020): sem parceiro, só o convite (FR-008 e FR-009); com
 * parceiro, a parceria com "Desfazer parceria" e a "Divisão do casal" (FR-010 a FR-017).
 */
export async function CoupleSettings({ settings }: CoupleSettingsProps) {
  if (!settings) return <NoPartnerCard />;
  const { t } = await getI18n();
  const { partner } = settings;
  return (
    <>
      <PartnerCard
        partner={partner}
        labels={{
          title: t("coupleSettings.partnerTitle"),
          description: t("coupleSettings.partnerDescription", { name: partner.firstName }),
          avatarAlt: t("profile.avatarAlt", { name: partner.displayName }),
        }}
      />
      <Card className="p-6">
        <CoupleSplitForm
          people={settings.people}
          initialMode={settings.rule.mode}
          initialLeftPercent={settings.initialLeftPercent}
        />
      </Card>
    </>
  );
}
