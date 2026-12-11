import mongoose from 'mongoose';

export const connectDB = async () => {
    const url = process.env.MONGO_URL;

    try {
        await mongoose.connect(url);
        console.log('Base de datos conectada');
    } catch (error) {
        console.log('Error al conectar a la base de datos');
        console.log(error);
    }
};
