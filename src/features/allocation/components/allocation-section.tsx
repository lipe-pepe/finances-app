import { getI18n } from "@/i18n/dictionaries";
import { AllocationSlider } from "@/features/allocation/components/allocation-slider";

/**
 * Divisão da receita entre o Momento Presente e o Momento Futuro (primeiro bloco da Receita). Os
 * valores ficam abaixo dos rótulos do próprio slider (feature 007).
 */
export async function AllocationSection({ revenueCents }: { revenueCents: number }) {
  const { t } = await getI18n();
  return (
    <section aria-labelledby="allocation-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="allocation-title" className="text-xl font-semibold">
          {t("allocation.title")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("allocation.description")}</p>
      </div>
      <AllocationSlider revenueCents={revenueCents} />
    </section>
  );
}
