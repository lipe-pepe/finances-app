import { Card } from "@/components/ui/card";
import type { CategoryOption } from "@/features/planning/queries";
import { WishForm } from "@/features/wishlist/components/wish-form";
import { WishList } from "@/features/wishlist/components/wish-list";
import type { WishItem } from "@/features/wishlist/queries";
import type { WishScope } from "@/features/wishlist/schemas";

type WishPanelProps = { scope: WishScope; wishes: WishItem[]; categories: CategoryOption[] };

/** Painel de uma aba da Lista de Desejos (feature 021): o formulário de novo desejo e a lista. */
export function WishPanel({ scope, wishes, categories }: WishPanelProps) {
  return (
    <Card className="flex flex-col gap-6 p-4 tablet:p-6">
      <WishForm mode="create" scope={scope} categories={categories} />
      <WishList scope={scope} wishes={wishes} categories={categories} />
    </Card>
  );
}
