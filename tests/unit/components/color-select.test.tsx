import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ColorSelect } from "@/features/profile/components/color-select";
import { USER_COLORS, USER_COLOR_BG_CLASSES, type UserColor } from "@/lib/user-color";
import { renderWithI18n } from "../../setup/i18n";

// Seletor de cor em lista (feature 018, FR-015 a FR-019)

const NAMES = [
  "Vermelho", "Laranja", "Amarelo", "Verde limão", "Verde", "Ciano",
  "Azul claro", "Azul", "Violeta", "Roxo", "Rosa",
];

type Props = {
  initial?: UserColor;
  unavailable?: { color: UserColor; label: string };
  errorMessage?: string;
  onChange?: (color: UserColor) => void;
};

function Harness({ initial, unavailable, errorMessage, onChange = () => undefined }: Props) {
  const [value, setValue] = useState<UserColor | undefined>(initial);
  return (
    <ColorSelect
      value={value}
      onChange={(color) => {
        setValue(color);
        onChange(color);
      }}
      unavailable={unavailable}
      errorMessage={errorMessage}
    />
  );
}

describe("ColorSelect", () => {
  it("tem o rótulo Cor e mostra o nome da cor atual fechado", () => {
    renderWithI18n(<Harness initial="blue" />);
    expect(screen.getByRole("combobox", { name: "Cor" })).toHaveTextContent("Azul");
  });

  it("sem cor escolhida mostra o placeholder", () => {
    renderWithI18n(<Harness />);
    expect(screen.getByRole("combobox", { name: "Cor" })).toHaveTextContent("Escolha uma cor");
  });

  it("aberto, tem as 11 cores na ordem do espectro, cada uma com amostra aria-hidden", async () => {
    const user = userEvent.setup();
    renderWithI18n(<Harness initial="blue" />);
    await user.click(screen.getByRole("combobox", { name: "Cor" }));
    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual(NAMES);
    options.forEach((option, index) => {
      const swatch = option.querySelector("span.rounded-full");
      expect(swatch).toHaveAttribute("aria-hidden", "true");
      expect(swatch).toHaveClass(USER_COLOR_BG_CLASSES[USER_COLORS[index]]);
    });
  });

  it("a cor indisponível vem desabilitada com o texto de quem a usa e não chama onChange", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithI18n(
      <Harness initial="blue" unavailable={{ color: "green", label: "Cor de Ana" }} onChange={onChange} />,
    );
    await user.click(screen.getByRole("combobox", { name: "Cor" }));
    const taken = await screen.findByRole("option", { name: /^Verde\s*Cor de Ana$/ });
    expect(taken).toHaveAttribute("aria-disabled", "true");
    expect(taken).toHaveAttribute("data-disabled");
    await user.click(taken);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("option", { name: "Vermelho" })).not.toHaveAttribute("aria-disabled", "true");
  });

  it("escolher outra cor chama onChange com o valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithI18n(<Harness initial="blue" onChange={onChange} />);
    await user.click(screen.getByRole("combobox", { name: "Cor" }));
    await user.click(await screen.findByRole("option", { name: "Rosa" }));
    expect(onChange).toHaveBeenCalledWith("pink");
    expect(screen.getByRole("combobox", { name: "Cor" })).toHaveTextContent("Rosa");
  });

  it("mostra o erro ligado ao select por aria-invalid e aria-describedby", () => {
    renderWithI18n(<Harness errorMessage="profile.color.takenByPartner" />);
    const trigger = screen.getByRole("combobox", { name: "Cor" });
    const error = screen.getByText("Essa cor já é do seu parceiro. Escolha outra.");
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveAttribute("aria-describedby", error.id);
  });

  it("dá para escolher só com o teclado", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderWithI18n(<Harness initial="blue" onChange={onChange} />);
    screen.getByRole("combobox", { name: "Cor" }).focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("violet");
  });
});
