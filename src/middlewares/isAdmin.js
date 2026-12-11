import user from '../models/user.models.js';
import Role from '../models/roles.models.js';
import dotenv from 'dotenv';

// COnfigurmaos las variables de entorno
dotenv.config();

// Obtenemos el rol de usuario para el administrador
const roleAdmin = process.env.SETUP_ROLE_ADMIN;

export const isAdmin = async (req, res, next) => {
    try {
        const userFound = await user.findById(req.user.id);

        if (!userFound) {
            return res.status(401).json({ message: ['No autorizado, usuario no encontrado'] });
        }

        // Obtenemos del rol de usuario que inicio sesion
        // comprobamos que es administrador
        const role = await Role.findById({ _id: userFound.role });
        if (!role) {
            // No se encuentra el rol del usuario

            return res
                .status(401)
                .json({ message: ['No autorizado, el rol para el usuario no esta definido'] });
        }

        if (role.role != roleAdmin) {
            return res.status(401).json({ message: ['No autorizado'] });
        }

        next();
    } catch (error) {
        return res.status(401).json({ message: ['No autorizado'] });
    } // fin del catch
}; // fin de export const
