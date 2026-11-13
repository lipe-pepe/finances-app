import { render, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  saveCarryForLocaleSwitch,
  takeCarriedValue,
  useLocaleSwitchCarry,
} from "@/i18n/locale-switch-carry";

function Probe({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  useLocaleSwitchCarry("part", value, setValue);
  return <p data-testid="value">{value}</p>;
}

describe("locale-switch-carry (feature 008)", () => {
  beforeEach(() => sessionStorage.clear());

  it("leva o valor atual para a página no outro idioma uma única vez", async () => {
    const first = render(<Probe initial="education" />);
    saveCarryForLocaleSwitch();
    first.unmount();

    const second = render(<Probe initial="essentials" />);
    await waitFor(() => expect(second.getByTestId("value")).toHaveTextContent("education"));
    second.unmount();

    // Uma nova abertura (ex.: recarregar) volta ao padrão
    const third = render(<Probe initial="essentials" />);
    expect(third.getByTestId("value")).toHaveTextContent("essentials");
    expect(takeCarriedValue("part")).toBeNull();
  });

  it("sem troca de idioma, nada é aplicado", () => {
    const { getByTestId } = render(<Probe initial="free" />);
    expect(getByTestId("value")).toHaveTextContent("free");
  });
});
