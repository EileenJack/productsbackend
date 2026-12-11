import express from 'express';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import { sanitizeMongoInput } from 'express-v5-mongo-sanitize';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

// importae la lectura de variables de ambiente
dotenv.config();

console.log('BackEnd: ', process.env.BASE_URL_BACKEND);
console.log('FrontEnd: ', process.env.BASE_URL_FRONTEND);

const app = express();

app.use(
    helmet({
        strictTransportSecurity: {
            maxAge: 31536000,
            includeSubDomains: true,
        },
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                objectSrc: ["'none'"],
                baseUri: ["'self'"],
                frameAncestors: ["'none'"],
            },
        },
        frameguard: { action: 'deny' },
        noSniff: true,
        referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
);

// No permitir el uso de camara
app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
});

app.use(morgan('dev'));
app.use(express.json());
app.use(sanitizeMongoInput);
app.use(cookieParser());

app.use(
    cors({
        origin: [process.env.BASE_URL_BACKEND, process.env.BASE_URL_FRONTEND],

        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        allowedHeaders: ['Content-Type'],
        credentials: true,
    }),
);

app.use(express.urlencoded({ extended: false }));

const scanLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // 100 peticiones por ventana
    message: { error: 'Demasiadas peticiones, intente más tarde' },
    standardHeaders: true, // devuelve los encabezados de error
    legacyHeaders: false, // No devuelve los headers de error
});

app.use(scanLimiter);
app.use(morgan('dev'));
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// Indicamos que el servidor utilice el onjeto authrutes
app.use('/api/', authRoutes);
app.use('/api/', productsRoutes);
app.use('/api/', orderRoutes);

// Ruta raiz del api, para mostrar informacion
app.get('/', (req, res) => {
    res.json({
        message: 'Bienvenido al API Rest de Productos',
        version: '1.0.0',
        rutasDisponibles: [
            { endpoint: '/api/register', method: 'POST', description: 'Registrar un nuevo usuario' },
            { endpoint: '/api/login', method: 'POST', description: 'Iniciar sesión' },
            { endpoint: '/', method: 'GET', description: 'Ruta inicial de la aplicación' },
        ],
    });
}); // Fin de app.get /

// Ruta health para monitorear el estado del servidor (la usa Render)
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'Productos API se está ejecutando correctamente',
    });
}); // Fin de app.get /health

// Manejo de errores 404 en el api
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Ruta no encontrada',
    });
}); // Fin de app.use 404

// importamos las rutas para usuarios
import authRoutes from './routes/auth.routes.js';

// Importamos las rutas para productos
import productsRoutes from './routes/products.routes.js';

// Importamos las rutas para las ordenes
import orderRoutes from './routes/order.routes.js';

export default app;
