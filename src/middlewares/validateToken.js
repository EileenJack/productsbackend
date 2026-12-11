import jwt from 'jsonwebtoken';
import { TOKEN_SECRET } from '../config.js';

export const authRequired = (req, res, next) => {
    // Obtenemos las cookies
    const { token } = req.cookies;

    // Si no hay un token vigente
    if (!token) {
        return res.status(401).json({
            message: ['No token, autorización denegada'],
        });
    }

    // Verificamos el token
    jwt.verify(token, TOKEN_SECRET, (err, user) => {
        if (err) {
            console.log(err);
            return res.status(403).json({
                message: ['Token invalido'],
            });
        }

        // Si el token es válido, guardamos el usuario
        req.user = user;

        next();
    });
};
