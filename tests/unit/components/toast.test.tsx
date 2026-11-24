import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast } from "@/components/toast";
import { renderWithI18n } from "../../setup/i18n";

// Aviso rápido (feature 011, research R7)

function Trigger({ message }: { message: string }) {
  const { show } = useToast();
  return (
    <button type="button" onClick={() => show(message)}>
      mostrar {message}
    </button>
  );
}

function renderToasts() {
  return renderWithI18n(
    <ToastProvider>
      <Trigger message="Primeira" />
      <Trigger message="Segunda" />
    </ToastProvider>,
  );
}

describe("Toast", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
  afterEach(() => vi.useRealTimers());

  it("mostra a mensagem como status e some depois de 4 s", () => {
    renderToasts();
    fireEvent.click(screen.getByRole("button", { name: "mostrar Primeira" }));
    expect(screen.getByRole("status")).toHaveTextContent("Primeira");
    act(() => vi.advanceTimersByTime(4000));
    expect(screen.queryByText("Primeira")).not.toBeInTheDocument();
  });

  it("fecha pelo botão e uma nova mensagem substitui a anterior", () => {
    renderToasts();
    fireEvent.click(screen.getByRole("button", { name: "mostrar Primeira" }));
    fireEvent.click(screen.getByRole("button", { name: "mostrar Segunda" }));
    expect(screen.getByRole("status")).toHaveTextContent("Segunda");
    expect(screen.queryByText("Primeira")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByText("Segunda")).not.toBeInTheDocument();
  });
});
