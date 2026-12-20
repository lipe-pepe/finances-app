import { cn } from "cn";
import Image from "next/image";
import { APP_NAME } from "@/lib/app-name";

type AppLogoProps = {
  /** Altura por classe de tamanho; a largura segue a proporção 3:1 da imagem */
  className?: string;
};

/**
 * Logo da plataforma nos dois temas (feature 017, FR-018 a FR-021): duas imagens, e o CSS mostra a
 * do tema em uso: `dark:` segue o `data-theme` do <html>, que reflete a escolha da pessoa ou, sem
 * escolha, o tema do sistema (feature 022; ver `@custom-variant dark` em globals.css), como no
 * exemplo "Theme detection" da documentação do `next/image`. Sem `preload`, para não baixar as duas. Só a imagem
 * visível tem texto alternativo, para o leitor de tela não ler o nome duas vezes.
 */
export function AppLogo({ className = "h-8 w-auto" }: AppLogoProps) {
  return (
    <>
      <Image
        src="/logoBright.png"
        alt={APP_NAME}
        width={2172}
        height={724}
        className={cn("dark:hidden", className)}
      />
      <Image
        src="/logoDark.png"
        alt=""
        width={2172}
        height={724}
        className={cn("hidden dark:block", className)}
      />
    </>
  );
}
