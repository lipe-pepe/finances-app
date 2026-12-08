import { describe, expect, it } from "vitest";
import {
  DEFAULT_USER_COLOR,
  USER_COLORS,
  USER_COLOR_BG_CLASSES,
  USER_COLOR_RING_CLASSES,
  userColorSchema,
} from "@/lib/user-color";

describe("user-color", () => {
  it("tem as 11 cores na ordem do espectro", () => {
    expect(USER_COLORS).toEqual([
      "red", "orange", "yellow", "lime", "green", "cyan",
      "light_blue", "blue", "violet", "purple", "pink",
    ]);
  });

  it("aceita as 11 cores e recusa valores inválidos", () => {
    for (const color of USER_COLORS) expect(userColorSchema.safeParse(color).success).toBe(true);
    for (const bad of ["grey", "", null]) {
      const result = userColorSchema.safeParse(bad);
      expect(result.success).toBe(false);
    }
    const result = userColorSchema.safeParse("grey");
    expect(!result.success && result.error.issues[0].message).toBe("validation.colorInvalid");
  });

  it("a cor padrão é azul", () => {
    expect(DEFAULT_USER_COLOR).toBe("blue");
  });

  it("cada cor tem classe de anel e de fundo", () => {
    for (const color of USER_COLORS) {
      const token = color.replace("_", "-");
      // Feature 024: com o contorno (-edge)
      expect(USER_COLOR_RING_CLASSES[color]).toBe(`ring-user-${token} outline-1 outline-offset-4 outline-user-${token}-edge`);
      expect(USER_COLOR_BG_CLASSES[color]).toBe(`bg-user-${token} inset-ring inset-ring-user-${token}-edge`);
    }
  });
});
