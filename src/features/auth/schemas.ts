import { z } from "zod";

// Credenciais de login (validadas no formulário e novamente na Server Action)
export const signInSchema = z.object({
  email: z.string().trim().pipe(z.email("validation.emailInvalid")),
  password: z.string().min(1, "validation.passwordRequired"),
  // Destino depois do login (feature 011); só links de convite são seguidos, o resto é ignorado
  next: z.string().optional(),
});

export type SignInInput = z.input<typeof signInSchema>;
