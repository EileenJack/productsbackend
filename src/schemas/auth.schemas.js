import { z } from 'zod';

export const registerSchema = z.object({
    username: z
        .string('Nombre del usuario requerido')
        .min(5, { error: 'El nombre de usuario debe tener al menos 5 caracteres' }),
    email: z.email({
        error: (email) =>
            email.input === undefined ? 'Email requerido' : 'Formato de email inválido',
    }),
    password: z
        .string('Contraseña requerida')
        .min(6, { error: 'La contraseña debe tener al menos 6 caracteres' }),
});

export const loginSchema = z.object({
    email: z.email({
        error: (email) =>
            email.input === undefined ? 'Email requerido' : 'Formato de email inválido',
    }),
    password: z
        .string('Contraseña requerida')
        .min(6, { error: 'La contraseña debe tener al menos 6 caracteres' }),
});
