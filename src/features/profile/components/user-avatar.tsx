"use client";
// Client Component: o fallback para as iniciais depende do evento de carregamento/erro da imagem
// no navegador (Avatar do Radix).

import { cn } from "cn";
import { USER_COLOR_RING_CLASSES, type UserColor } from "@/lib/user-color";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const SIZE_CLASSES = {
  sm: { root: "size-9", text: "text-sm" },
  md: { root: "size-12", text: "text-base" },
  lg: { root: "size-24", text: "text-3xl" },
} as const;

type UserAvatarProps = {
  /** URL da foto (assinada ou prévia local); null mostra as iniciais */
  avatarUrl: string | null;
  initials: string;
  alt: string;
  size: keyof typeof SIZE_CLASSES;
  /** Cor da pessoa; vira o contorno do avatar (feature 013) */
  color: UserColor;
  className?: string;
};

/** Foto do usuário em círculo, com o contorno na cor da pessoa (feature 013, FR-007). */
export function UserAvatar({ avatarUrl, initials, alt, size, color, className }: UserAvatarProps) {
  return (
    <Avatar
      data-testid="user-avatar"
      className={cn(
        SIZE_CLASSES[size].root,
        "ring-2 ring-offset-2 ring-offset-background after:hidden",
        USER_COLOR_RING_CLASSES[color],
        className,
      )}
    >
      {avatarUrl ? <AvatarImage src={avatarUrl} alt={alt} /> : null}
      <AvatarFallback className={cn("font-semibold", SIZE_CLASSES[size].text)}>
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
