import mongoose from 'mongoose';

// Esquema para los productos de una orden
const orderItemSchema = new mongoose.Schema({
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
    },
    name: {
        type: String,
        required: true,
    },
    price: {
        type: Number,
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
    },
});

const OrderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'user',
            required: true,
        },
        items: [orderItemSchema],
        subTotal: {
            type: Number,
            required: true,
        },
        iva: {
            type: Number,
            required: true,
        },
        total: {
            type: Number,
            required: true,
        },
        totalProducts: {
            type: Number,
            required: true,
        },
        payment: {
            paymentMethod: {
                type: String,
                required: true,
                enum: ['card', 'pickup', 'transfer', 'cash'],
                default: 'card',
            },
            cardDetails: {
                cardNumber: {
                    type: String,
                    trim: true,
                    required: function () {
                        return this.payment?.paymentMethod === 'card';
                    },
                },
            },
            shippingAddress: {
                address: {
                    type: String,
                    trim: true,
                    required: function () {
                        return this.payment?.paymentMethod === 'card';
                    },
                },
                name: {
                    type: String,
                    trim: true,
                    required: function () {
                        return this.payment?.paymentMethod === 'card';
                    },
                },
                phone: {
                    type: String,
                    trim: true,
                    required: function () {
                        return this.payment?.paymentMethod === 'card';
                    },
                    validate: {
                        validator: function (v) {
                            return !v || /^[\d\s+\-()]{7,20}$/.test(v);
                        },
                        message: (props) => `${props.value} no es un número de teléfono válido`,
                    },
                },
            },
            userName: {
                type: String,
                trim: true,
                required: function () {
                    return this.payment?.paymentMethod === 'pickup';
                },
            },
        },
        status: {
            type: String,
            enum: ['received', 'confirmed', 'cancelled', 'delivered'],
            default: 'received',
        },
    },
    {
        timestamps: true,
    },
);

export default mongoose.model('Orders', OrderSchema);
