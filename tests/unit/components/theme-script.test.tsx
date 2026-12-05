import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeScript } from "@/components/theme-script";

// Script do tema no <head> (feature 022, FR-005; correção do aviso de <script> e do remount)

afterEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

describe("ThemeScript", () => {
  it("no cliente, o <script> é text/plain: o React não o executa nem avisa", () => {
    const { container } = render(<ThemeScript />);
    expect(container.querySelector("script")).toHaveAttribute("type", "text/plain");
  });

  it("ao montar, reaplica o tema salvo no <html>", () => {
    localStorage.setItem("theme", "dark");
    render(<ThemeScript />);
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });
});
