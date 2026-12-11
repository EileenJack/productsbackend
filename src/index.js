import app from './app.js';
import { connectDB } from './db.js';
import dotenv from 'dotenv';
import { v2 as cloudinary } from 'cloudinary';

// configuracion de variables de entorno para la conexion a cloudinary
dotenv.config();

connectDB();

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Render asigna el puerto en la variable PORT; localmente se usa 4000
const PORT = process.env.PORT || 4000;
app.listen(PORT);
console.log('Servidor corriendo en el puerto ' + PORT);
