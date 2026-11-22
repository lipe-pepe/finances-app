import { describe, expect, it } from "vitest";
import { resolveFlowRedirect } from "@/lib/planning-flow";

describe("resolveFlowRedirect", () => {
  describe("fluxo individual", () => {
    it("com casal, vai ao fluxo do casal", () => {
      expect(resolveFlowRedirect({ flow: "personal", hasCouple: true })).toBe("other-flow");
    });
    it("sem casal e confirmado, vai à página livre", () => {
      expect(resolveFlowRedirect({ flow: "personal", hasCouple: false, confirmed: true })).toBe("free-page");
    });
    it("sem casal e não confirmado, o fluxo abre", () => {
      expect(resolveFlowRedirect({ flow: "personal", hasCouple: false, confirmed: false })).toBeNull();
    });
  });

  describe("fluxo do casal", () => {
    it("sem casal, volta à Home", () => {
      expect(resolveFlowRedirect({ flow: "couple", hasCouple: false })).toBe("home");
    });
    it("confirmado, vai à página livre do casal", () => {
      expect(resolveFlowRedirect({ flow: "couple", hasCouple: true, confirmed: true })).toBe("free-page");
    });
    it("não confirmado, o fluxo abre", () => {
      expect(resolveFlowRedirect({ flow: "couple", hasCouple: true, confirmed: false })).toBeNull();
    });
  });

  describe("página livre do casal", () => {
    it("sem casal, volta à Home", () => {
      expect(resolveFlowRedirect({ flow: "couple-page", hasCouple: false })).toBe("home");
    });
    it("com casal não confirmado, vai ao fluxo do casal", () => {
      expect(resolveFlowRedirect({ flow: "couple-page", hasCouple: true, confirmed: false })).toBe("other-flow");
    });
    it("com casal confirmado, a página abre", () => {
      expect(resolveFlowRedirect({ flow: "couple-page", hasCouple: true, confirmed: true })).toBeNull();
    });
  });
});
