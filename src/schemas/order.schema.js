import { z } from 'zod';

// Esquema para los productos del carrito
const cartItemSchema = z.object({
    productId: z
        .string({ required_error: 'El id del producto es requerido' })
        .min(1, { message: 'El id del producto es requerido' }),
    quantity: z
        .number({ required_error: 'La cantidad es requerida' })
        .int({ message: 'La cantidad debe ser un número entero' })
        .min(1, { message: 'La cantidad debe ser al menos 1' }),
});

// Esquema para los datos de la tarjeta (solo los últimos 4 dígitos)
const cardDetailSchema = z.object({
    cardNumber: z
        .string({ required_error: 'El número de tarjeta es requerido' })
        .trim()
        .max(4, { message: 'Solo se permiten los últimos 4 dígitos de la tarjeta' })
        .regex(/^\d{4}$/, { message: 'Deben ser los últimos 4 dígitos de la tarjeta' }),
});

// Esquema para la dirección de envío
const shippingAddressSchema = z.object({
    address: z
        .string({ required_error: 'La dirección es requerida' })
        .trim()
        .min(5, { message: 'La dirección debe tener al menos 5 caracteres' }),
    name: z
        .string({ required_error: 'El nombre es requerido' })
        .trim()
        .min(3, { message: 'El nombre debe tener al menos 3 caracteres' }),
    phone: z
        .string({ required_error: 'El teléfono es requerido' })
        .trim()
        .min(7, { message: 'El teléfono debe tener al menos 7 caracteres' })
        .max(20, { message: 'El teléfono debe tener máximo 20 caracteres' })
        .regex(/^[\d\s+\-()]{7,20}$/, { message: 'El teléfono no es válido' }),
});

// Esquema para el método de pago
const paymentMethodSchema = z.discriminatedUnion('paymentMethod', [
    z.object({
        paymentMethod: z.literal('card'),
        cardDetails: cardDetailSchema,
        shippingAddress: shippingAddressSchema,
    }),
    z.object({
        paymentMethod: z.literal('pickup'),
        userName: z
            .string({ required_error: 'El nombre de quien recoge es requerido' })
            .trim()
            .min(3, { message: 'El nombre de quien recoge debe tener al menos 3 caracteres' }),
    }),
]);

// Esquema para la orden
export const orderSchema = z.object({
    items: z.array(cartItemSchema).min(1, { message: 'La orden debe tener al menos un producto' }),
    payment: paymentMethodSchema,
    status: z.enum(['received', 'confirmed', 'cancelled', 'delivered']).default('received'),
});
