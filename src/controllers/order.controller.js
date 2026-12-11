import Products from '../models/product.models.js';
import Orders from '../models/order.models.js';
import User from '../models/user.models.js';
import Role from '../models/roles.models.js';
import dotenv from 'dotenv';

dotenv.config();

const CONST_IVA = 0.16;
const ALLOWED_STATUS = ['received', 'confirmed', 'cancelled', 'delivered'];

// Función auxiliar para saber si el usuario que hace la petición es administrador
const userIsAdmin = async (userId) => {
    const userFound = await User.findById(userId);
    if (!userFound) return false;
    const role = await Role.findById(userFound.role);
    return !!role && role.role === process.env.SETUP_ROLE_ADMIN;
}; // Fin de userIsAdmin

// Función para crear una orden
export const createOrder = async (req, res) => {
    // Productos a los que ya se les descontó el stock (para revertir en caso de error)
    const decremented = [];
    try {
        const { items, payment } = req.body;

        // Obtenemos de la base de datos los productos de la orden
        const productIds = items.map((item) => item.productId);
        const dbProducts = await Products.find({ _id: { $in: productIds } });
        const productsById = new Map(dbProducts.map((p) => [p._id.toString(), p]));

        // Validamos que existan los productos y que haya stock suficiente
        for (const item of items) {
            const product = productsById.get(item.productId);
            if (!product) {
                return res.status(400).json({
                    message: [`Producto ${item.productId} no encontrado en la base de datos`],
                });
            }
            if (product.quantity < item.quantity) {
                return res.status(400).json({
                    message: [`No hay suficiente stock en existencia para el producto ${product.name}`],
                });
            }
        }

        // Construimos los items de la orden con el precio de la base de datos
        // (nunca confiamos en el precio enviado por el cliente)
        const orderItems = items.map((item) => {
            const product = productsById.get(item.productId);
            return {
                productId: product._id,
                name: product.name,
                quantity: item.quantity,
                price: product.price,
            };
        });

        // Calculamos los totales en el backend
        const subTotal = Number(
            orderItems.reduce((acc, item) => acc + item.price * item.quantity, 0).toFixed(2),
        );
        const iva = Number((subTotal * CONST_IVA).toFixed(2));
        const total = Number((subTotal + iva).toFixed(2));
        const totalProducts = orderItems.reduce((acc, item) => acc + item.quantity, 0);

        // Descontamos el stock de forma atómica, solo si aún hay existencia suficiente
        for (const item of orderItems) {
            const result = await Products.updateOne(
                { _id: item.productId, quantity: { $gte: item.quantity } },
                { $inc: { quantity: -item.quantity } },
            );
            if (result.modifiedCount === 0) {
                // Revertimos el stock de los productos ya descontados
                for (const done of decremented) {
                    await Products.updateOne(
                        { _id: done.productId },
                        { $inc: { quantity: done.quantity } },
                    );
                }
                return res.status(500).json({
                    message: [`No se pudo actualizar el stock del producto ${item.name}`],
                });
            }
            decremented.push(item);
        }

        // Creamos la orden
        const order = await Orders.create({
            user: req.user.id,
            items: orderItems,
            subTotal,
            iva,
            total,
            totalProducts,
            payment,
            status: 'received',
        });

        res.json(order);
    } catch (error) {
        console.log(error);
        // Si falla la creación de la orden, revertimos el stock descontado
        for (const done of decremented) {
            await Products.updateOne({ _id: done.productId }, { $inc: { quantity: done.quantity } });
        }
        res.status(400).json({ message: ['Error al crear la orden'] });
    }
}; // Fin de createOrder

// Función para actualizar el status de una orden
export const updateOrderStatus = async (req, res) => {
    try {
        const { status } = req.body;

        // Validamos que el status sea uno de los permitidos
        if (!ALLOWED_STATUS.includes(status)) {
            return res.status(400).json({ message: ['Status de la orden no válido'] });
        }

        // Obtenemos la orden actual
        const dbOrder = await Orders.findById(req.params.id);
        if (!dbOrder) {
            return res.status(400).json({ message: ['Orden no encontrada'] });
        }

        // Un usuario regular solo puede cancelar sus propias órdenes
        const admin = await userIsAdmin(req.user.id);
        if (!admin) {
            if (dbOrder.user.toString() !== req.user.id || status !== 'cancelled') {
                return res.status(401).json({ message: ['No autorizado'] });
            }
        }

        // Una orden cancelada ya no puede cambiar de status
        if (dbOrder.status === 'cancelled') {
            return res
                .status(400)
                .json({ message: ['No se puede cambiar el status de una orden cancelada'] });
        }

        // Una orden entregada no se puede cancelar
        if (dbOrder.status === 'delivered' && status === 'cancelled') {
            return res
                .status(400)
                .json({ message: ['No se puede cancelar una orden entregada'] });
        }

        const order = await Orders.findByIdAndUpdate(req.params.id, { status }, { returnDocument: 'after' });

        // Si la orden se canceló, regresamos el stock de los productos
        if (status === 'cancelled' && dbOrder.status !== 'cancelled') {
            for (const item of dbOrder.items) {
                await Products.updateOne(
                    { _id: item.productId },
                    { $inc: { quantity: item.quantity } },
                );
            }
        }

        res.json(order);
    } catch (error) {
        console.log(error);
        res.status(400).json({ message: ['Error al actualizar el status de la orden'] });
    }
}; // Fin de updateOrderStatus

// Función para obtener todas las ordenes para el administrador
export const getAllOrders = async (req, res) => {
    try {
        const orders = await Orders.find().sort({ createdAt: -1 }).populate({
            path: 'items.productId',
            model: 'Product',
            select: 'image',
        });

        res.json(orders);
    } catch (error) {
        console.log(error);
        res.status(400).json({ message: ['Error al obtener todas las ordenes'] });
    }
}; // Fin de getAllOrders

// Función para obtener todas las ordenes de un usuario específico
export const getUserOrders = async (req, res) => {
    try {
        const orders = await Orders.find({ user: req.user.id }).sort({ createdAt: -1 }).populate({
            path: 'items.productId',
            model: 'Product',
            select: 'image',
        });

        if (!orders) return res.json([]);

        res.json(orders);
    } catch (error) {
        console.log(error);
        res.status(400).json({ message: ['Error al obtener todas las ordenes'] });
    }
}; // Fin de getUserOrders

// Función para obtener una orden por Id
export const getOrderById = async (req, res) => {
    try {
        const order = await Orders.findById(req.params.id).populate({
            path: 'items.productId',
            model: 'Product',
            select: 'image',
        });

        if (!order) {
            return res.status(404).json({ message: ['Error no se encontró la orden'] });
        }

        // Un usuario regular solo puede ver sus propias órdenes
        if (order.user.toString() !== req.user.id && !(await userIsAdmin(req.user.id))) {
            return res.status(404).json({ message: ['Error no se encontró la orden'] });
        }

        res.json(order);
    } catch (error) {
        console.log(error);
        res.status(400).json({ message: ['Error al obtener la orden'] });
    }
}; // Fin de getOrderById

// Función para eliminar una orden solo si el status es cancelado
export const deleteOrder = async (req, res) => {
    try {
        const order = await Orders.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: ['Error no se encontró la orden para eliminar'] });
        }

        if (order.status !== 'cancelled') {
            return res
                .status(404)
                .json({ message: ['Error, solo se pueden eliminar ordenes canceladas'] });
        }

        await Orders.findByIdAndDelete(req.params.id);

        res.json(order);
    } catch (error) {
        console.log(error);
        res.status(400).json({ message: ['Error al eliminar la orden'] });
    }
}; // Fin de deleteOrder
