"use client";
// Client Component: a edição acontece no próprio item (formulário React Hook Form) e as listas
// mudam só na tela até a etapa ser salva.

import { Pencil, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { CategoryIconTooltip } from "@/components/category-icon-tooltip";
import { FormFieldError } from "@/components/form-field-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { itemFormSchema } from "@/features/couple-planning/schemas";
import { useI18n } from "@/i18n/i18n-provider";
import { centsToInputString } from "@/lib/money";

/** Item exibido na lista; `key` é estável entre edições (o id do useFieldArray). */
export type PlannedListItem = {
  key: string;
  name: string;
  amountCents: number;
  /** Só nas listas com ícone: nome da categoria (null = meta sem categoria) */
  categoryName?: string | null;
  /** "Total" de uma meta vinda da Lista de Metas (feature 023) */
  listItemTotalCents?: number | null;
};

type PlannedItemListProps = {
  items: PlannedListItem[];
  emptyMessage: string;
  /** Mostra o ícone da categoria de cada item (gastos e metas) */
  showIcons?: boolean;
  /** Edita só nome e valor (a categoria não muda, FR-010) */
  onUpdate: (index: number, values: { name: string; amountCents: number }) => void;
  /** Apaga na hora, sem confirmar (nas etapas dos fluxos, onde só a tela muda) */
  onRemove?: (index: number) => void;
  /**
   * Substitui o botão de apagar, por exemplo por um diálogo de confirmação que apaga no servidor
   * (aba Casal do Planejamento, feature 015).
   */
  renderRemove?: (item: PlannedListItem, index: number) => ReactNode;
  /** Avisa quando há item em edição, para o aviso de não salvos (FR-011) */
  onEditingChange?: (editing: boolean) => void;
};

export function PlannedItemList({
  items,
  emptyMessage,
  showIcons = false,
  onUpdate,
  onRemove,
  renderRemove,
  onEditingChange,
}: PlannedItemListProps) {
  const { t, formatMoney } = useI18n();
  const [editingKeys, setEditingKeys] = useState<ReadonlySet<string>>(new Set());

  // Um item apagado (ou substituído por "copiar") deixa de contar como em edição
  const liveEditing = [...editingKeys].filter((key) => items.some((item) => item.key === key));
  const isEditing = liveEditing.length > 0;
  // O callback fica numa ref: quem usa a lista costuma passar uma função nova a cada render
  const onEditingChangeRef = useRef(onEditingChange);
  useEffect(() => {
    onEditingChangeRef.current = onEditingChange;
  });
  useEffect(() => {
    onEditingChangeRef.current?.(isEditing);
  }, [isEditing]);

  function setEditing(key: string, editing: boolean) {
    setEditingKeys((current) => {
      const next = new Set(current);
      if (editing) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  if (items.length === 0) {
    // Sem mensagem (ex.: há a linha do casal acima), a lista vazia não mostra nada
    return emptyMessage ? <p className="text-sm text-muted-foreground">{emptyMessage}</p> : null;
  }

  return (
    <ul className="flex flex-col divide-y">
      {items.map((item, index) => (
        <li key={item.key} className="py-2">
          {editingKeys.has(item.key) ? (
            <EditRow
              item={item}
              onCancel={() => setEditing(item.key, false)}
              onSave={(values) => {
                onUpdate(index, values);
                setEditing(item.key, false);
              }}
            />
          ) : (
            <div className="flex items-center gap-3">
              {/* Só o ícone com tooltip identifica a categoria; o nome dela não aparece (feature 022, FR-015) */}
              {showIcons && <CategoryIconTooltip categoryName={item.categoryName ?? null} />}
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{item.name}</span>
                {item.listItemTotalCents != null && (
                  <span className="text-sm text-muted-foreground">
                    {t("lists.goalTotal", { amount: formatMoney(item.listItemTotalCents) })}
                  </span>
                )}
              </div>
              <span className="font-semibold tabular-nums">{formatMoney(item.amountCents)}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("common.editLabel", { name: item.name })}
                onClick={() => setEditing(item.key, true)}
              >
                <Pencil />
              </Button>
              {renderRemove ? (
                renderRemove(item, index)
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("common.deleteLabel", { name: item.name })}
                  onClick={() => onRemove?.(index)}
                >
                  <Trash2 />
                </Button>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

type EditRowProps = {
  item: PlannedListItem;
  onCancel: () => void;
  onSave: (values: { name: string; amountCents: number }) => void;
};

type EditValues = { name: string; amount: string };
type EditParsed = { name: string; amount: number };

function EditRow({ item, onCancel, onSave }: EditRowProps) {
  const { t, locale, currencySymbol } = useI18n();
  const fieldId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditValues, unknown, EditParsed>({
    resolver: zodResolver(itemFormSchema(locale)) as unknown as Resolver<EditValues, unknown, EditParsed>,
    defaultValues: { name: item.name, amount: centsToInputString(item.amountCents, locale) },
  });
  const save = handleSubmit((values) => onSave({ name: values.name, amountCents: values.amount }));
  const nameId = `${fieldId}-name`;
  const amountId = `${fieldId}-amount`;

  return (
    <div
      role="group"
      aria-label={t("common.editLabel", { name: item.name })}
      onKeyDown={(event) => {
        // O Enter não envia a etapa inteira: só salva o item em edição
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          void save();
        }
      }}
      className="flex flex-col gap-3 tablet:flex-row tablet:items-start"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Label htmlFor={nameId}>{t("couplePlanning.itemName")}</Label>
        <Input
          id={nameId}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? `${nameId}-error` : undefined}
          {...register("name")}
        />
        <FormFieldError id={`${nameId}-error`} message={errors.name?.message} />
      </div>
      <div className="flex flex-col gap-1.5 tablet:w-36">
        <Label htmlFor={amountId}>{t("common.amountLabel", { symbol: currencySymbol() })}</Label>
        <Input
          id={amountId}
          inputMode="decimal"
          aria-invalid={Boolean(errors.amount)}
          aria-describedby={errors.amount ? `${amountId}-error` : undefined}
          {...register("amount")}
        />
        <FormFieldError id={`${amountId}-error`} message={errors.amount?.message} />
      </div>
      {/* Mesmo espaçador do formulário de adicionar: botões alinhados aos campos (feature 022, FR-016) */}
      <div className="flex flex-col gap-1.5">
        <span aria-hidden="true" className="hidden text-sm leading-none tablet:block">
          &nbsp;
        </span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
          <Button type="button" onClick={() => void save()}>
            {t("common.save")}
          </Button>
        </div>
      </div>
    </div>
  );
}
