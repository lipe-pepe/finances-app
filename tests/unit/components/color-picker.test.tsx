import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { ColorPicker } from "@/features/profile/components/color-picker";
import type { UserColor } from "@/lib/user-color";
import { renderWithI18n } from "../../setup/i18n";

type Props = {
  initial?: UserColor;
  unavailable?: { color: UserColor; label: string };
  errorMessage?: string;
};

function Harness({ initial, unavailable, errorMessage }: Props) {
  const { register } = useForm<{ color?: UserColor }>({ defaultValues: { color: initial } });
  return <ColorPicker register={register("color")} unavailable={unavailable} errorMessage={errorMessage} />;
}

describe("ColorPicker", () => {
  it("mostra as 11 opções na ordem do espectro, com o nome escrito", () => {
    renderWithI18n(<Harness initial="blue" />);
    const names = screen.getAllByRole("radio").map((radio) => radio.closest("label")?.textContent);
    expect(names).toEqual([
      "Vermelho", "Laranja", "Amarelo", "Verde limão", "Verde", "Ciano",
      "Azul claro", "Azul", "Violeta", "Roxo", "Rosa",
    ]);
    expect(screen.getByRole("group", { name: "Cor" })).toBeInTheDocument();
  });

  it("marca a opção atual e muda com o clique e com as setas do teclado", async () => {
    const user = userEvent.setup();
    renderWithI18n(<Harness initial="blue" />);
    expect(screen.getByRole("radio", { name: "Azul" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Verde" }));
    expect(screen.getByRole("radio", { name: "Verde" })).toBeChecked();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Ciano" })).toBeChecked();
  });

  it("deixa a cor indisponível desabilitada, com o texto de quem a usa", () => {
    renderWithI18n(<Harness initial="blue" unavailable={{ color: "green", label: "Cor de Ana" }} />);
    expect(screen.getByRole("radio", { name: /Verde$|Verde\s*Cor de Ana/ })).toBeDisabled();
    expect(screen.getByText("Cor de Ana")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Vermelho" })).toBeEnabled();
  });

  it("mostra o erro ligado ao grupo por aria-describedby", () => {
    renderWithI18n(<Harness errorMessage="profile.color.takenByPartner" />);
    const error = screen.getByText("Essa cor já é do seu parceiro. Escolha outra.");
    expect(screen.getByRole("group")).toHaveAttribute("aria-describedby", error.id);
  });
});
