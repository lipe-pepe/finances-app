import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppLogo } from "@/components/app-logo";

// Logo clara e escura da plataforma (feature 017, US6)

describe("AppLogo", () => {
  it("tem duas imagens: a clara some no tema escuro e a escura só aparece nele", () => {
    const { container } = render(<AppLogo />);
    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(2);
    expect(images[0].getAttribute("src")).toContain(encodeURIComponent("/logoBright.png"));
    expect(images[0]).toHaveClass("dark:hidden");
    expect(images[1].getAttribute("src")).toContain(encodeURIComponent("/logoDark.png"));
    expect(images[1]).toHaveClass("hidden", "dark:block");
  });

  it("só uma imagem tem o nome do produto como alt; a outra é decorativa", () => {
    const { container } = render(<AppLogo />);
    const alts = [...container.querySelectorAll("img")].map((image) => image.getAttribute("alt"));
    expect(alts).toEqual(["Duplan", ""]);
  });

  it("não pré-carrega as imagens e usa a proporção 3:1 com altura por classe", () => {
    const { container } = render(<AppLogo className="h-12 w-auto" />);
    for (const image of container.querySelectorAll("img")) {
      expect(image).toHaveAttribute("width", "2172");
      expect(image).toHaveAttribute("height", "724");
      expect(image).toHaveClass("h-12", "w-auto");
      expect(image).not.toHaveAttribute("fetchpriority", "high");
    }
    expect(document.querySelector('link[rel="preload"]')).toBeNull();
  });

  // Feature 026 (FR-023): clara no tema claro, escura no escuro, seguindo o tema escolhido
  it("o `dark:` segue o data-theme escolhido pela pessoa, não só o tema do sistema", () => {
    const css = readFileSync(resolve(__dirname, "../../../src/app/globals.css"), "utf8");
    expect(css).toContain("@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));");
  });

  it("a logo clara mostra o nome do produto e a escura é decorativa", () => {
    const { container } = render(<AppLogo />);
    const [bright, dark] = [...container.querySelectorAll("img")];
    expect(bright.getAttribute("src")).toContain(encodeURIComponent("/logoBright.png"));
    expect(bright.getAttribute("alt")).toBe("Duplan");
    expect(dark.getAttribute("src")).toContain(encodeURIComponent("/logoDark.png"));
    expect(dark.getAttribute("alt")).toBe("");
  });
});
