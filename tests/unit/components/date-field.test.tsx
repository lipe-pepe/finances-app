import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { DateField } from "@/components/date-field";
import { renderWithI18n } from "../../setup/i18n";

// Campo de data no formato do idioma (feature 022, US5, FR-008)

function Harness({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return <DateField id="date" value={value} onChange={setValue} min="2026-12-01" max="2026-12-31" />;
}

function nativeInput(container: HTMLElement): HTMLInputElement {
  return container.querySelector('input[type="date"]') as HTMLInputElement;
}

describe("DateField", () => {
  it("em português, o padrão é DD/MM/AAAA", () => {
    renderWithI18n(<Harness initial="05/12/2026" />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("05/12/2026");
    expect(input).toHaveAttribute("placeholder", "DD/MM/AAAA");
  });

  it("em inglês, o padrão é MM/DD/YYYY", () => {
    renderWithI18n(<Harness />, { locale: "en-US" });
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "MM/DD/YYYY");
  });

  it("digitar só números insere as barras", async () => {
    const user = userEvent.setup();
    renderWithI18n(<Harness />);
    await user.type(screen.getByRole("textbox"), "03122026");
    expect(screen.getByRole("textbox")).toHaveValue("03/12/2026");
  });

  it("o botão do calendário tem 44 px e abre o calendário nativo no dia digitado", async () => {
    const user = userEvent.setup();
    const { container } = renderWithI18n(<Harness initial="03/12/2026" />);
    const native = nativeInput(container);
    const showPicker = vi.fn();
    Object.assign(native, { showPicker });
    const button = screen.getByRole("button", { name: "Escolher data" });
    expect(button).toHaveClass("size-11");
    await user.click(button);
    expect(showPicker).toHaveBeenCalledTimes(1);
    expect(native.value).toBe("2026-12-03");
    expect(native).toHaveAttribute("min", "2026-12-01");
    expect(native).toHaveAttribute("max", "2026-12-31");
  });

  it("escolher no calendário preenche o texto no formato do idioma", () => {
    const { container } = renderWithI18n(<Harness />);
    fireEvent.change(nativeInput(container), { target: { value: "2026-12-24" } });
    expect(screen.getByRole("textbox")).toHaveValue("24/12/2026");
  });

  it("o campo nativo fica fora da ordem de tabulação e escondido dos leitores de tela", () => {
    const { container } = renderWithI18n(<Harness />);
    const native = nativeInput(container);
    expect(native).toHaveAttribute("tabindex", "-1");
    expect(native).toHaveAttribute("aria-hidden", "true");
  });
});
