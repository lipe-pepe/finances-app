import { Card } from "@/components/ui/card";
import type { CouplePerson } from "@/features/couple/queries";
import { DissolveCoupleButton } from "@/features/couple-settings/components/dissolve-couple-button";
import { UserAvatar } from "@/features/profile/components/user-avatar";

type PartnerCardProps = {
  partner: CouplePerson;
  /** Textos já traduzidos no servidor */
  labels: { title: string; description: string; avatarAlt: string };
};

/**
 * Parceria na seção Casal (feature 020, FR-010 e FR-011): foto ou iniciais na cor do parceiro, com
 * o nome junto (a cor nunca aparece sozinha), e a ação "Desfazer parceria" no rodapé.
 */
export function PartnerCard({ partner, labels }: PartnerCardProps) {
  return (
    <Card className="flex flex-col gap-5 p-6">
      <h2 className="text-lg font-semibold">{labels.title}</h2>
      <div className="flex min-w-0 items-center gap-4">
        <UserAvatar
          avatarUrl={partner.avatarUrl}
          initials={partner.initials}
          alt={labels.avatarAlt}
          size="md"
          color={partner.color}
        />
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-semibold">{partner.displayName}</span>
          <span className="text-sm text-muted-foreground">{labels.description}</span>
        </div>
      </div>
      <DissolveCoupleButton partnerFirstName={partner.firstName} />
    </Card>
  );
}
