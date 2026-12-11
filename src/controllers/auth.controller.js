// Importamos el modelo de datos
import user from '../models/user.models.js';
import Role from '../models/roles.models.js';
import bcryptjs from 'bcryptjs';
import { createAccessToken } from '../libs/jwt.js';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { TOKEN_SECRET } from '../config.js';

// COnfiguramos las variables de entorno
dotenv.config();

// Obtenemos el rol de usuario para el registro de usuarios
const roleUser = process.env.SETUP_ROLE_USER;

// Obtenemos el rol del admonostrador para el login
const roleAdmin = process.env.SETUP_ROLE_ADMIN;

// Funcionpara validar el token de inicio de sesion
export const verifyToken = async (req, res) => {
    try {
        const { token } = req.cookies;
        if (!token) {
            return res.status(401).json({ message: ['No autorizado'] });
        }
        const payload = jwt.verify(token, TOKEN_SECRET, { algorithms: ['HS256'] });

        // Buscamos el usuario del toke e la db
        const userFound = await user.findById(payload.id).populate('role');

        if (!userFound) {
            return res.status(401).json({ message: ['No autorizado'] });
        }

        if (!userFound.role) {
            return res.status(401).json({ message: ['No autorizado, error en la cuenta'] });
        }

        let isAdmin = false;

        if (roleAdmin === userFound.role.role) {
            isAdmin = true;
        }

        res.json({
            username: userFound.username,
            email: userFound.email,
            isAdmin,
        });
    } catch (error) {
        return res.status(401).json({ message: ['No autorizado'] });
    }
};

// Función para registrar usuarios
export const register = async (req, res) => {
    const { username, email, password } = req.body;

    try {
        // Verificamos si el email ya existe en la bd
        const userFound = await user.findOne({ email });

        if (userFound) {
            return res.status(400).json({
                message: ['El email ya está registrado'],
            });
        }

        const passwordHash = await bcryptjs.hash(password, 10);

        // Obtener el rol pr defecto para los usuarios
        const role = await Role.findOne({ role: roleUser });
        if (!role) {
            return res.status(400).json({ message: ['El rol para usuarios ono esta definido'] });
        }

        const newUser = new user({
            username,
            email,
            password: passwordHash,
            role: role._id,
        });

        const userSaved = await newUser.save();

        // Generar la cookie de inicio de sesión
        const token = await createAccessToken({
            id: userSaved._id,
        });

        // Verificamos si el token es para el entonro o el servidor en la nube
        if (process.env.ENVIROMENT == 'local') {
            res.cookie('token', token, {
                sameSite: 'lax',
            });
        } else {
            res.cookie('token', token, {
                sameSite: 'none',
                secure: true,
                httpOnly: true,
            });
        } // fin del process enviroment

        res.json({
            username: userSaved.username,
            email: userSaved.email,
            isAdmin: false,
        });
    } catch (error) {
        console.log(error);
        return res.status(400).json({
            message: 'Error al registrar el usuario',
        });
    }
}; // Fin de register

// Función para iniciar sesión
export const login = async (req, res) => {
    const { email, password } = req.body;
    try {
        // Buscamos el email en la bd
        const userFound = await user.findOne({ email });

        if (!userFound) {
            // No se encuentra en la bd
            return res.status(400).json({
                message: ['Datos de acceso incorrectos'],
            });
        }

        // Comparamos el password que envió el usuario con el de la bd
        const isMatch = await bcryptjs.compare(password, userFound.password);

        if (!isMatch) {
            // No coinciden
            return res.status(400).json({
                message: ['Datos de acceso incorrectos'],
            });
        }

        // Existe en la bd y su password es correcto
        // Generamos el token de inicio de sesión y retornamos sus datos
        const token = await createAccessToken({
            id: userFound._id,
        });

        // Verificar si el token es ocal o en la nube
        if (process.env.ENVIRONMENT == 'local') {
            res.cookie('token', token, {
                sameSite: 'lax',
            });
        } else {
            res.cookie('token', token, {
                sameSite: 'none',
                secure: true,
                httpOnly: true,
            });
        } // fin del process enviroment

        const role = await Role.findById({ _id: userFound.role });

        if (!role) {
            return res.status(400).json({ message: ['El rol para el usuario no esta definido '] });
        }

        // consultar si es admin o user
        const roleAdminDB = await Role.findOne({ role: roleAdmin });
        let isAdmin = false;

        if (roleAdminDB.role === role.role) {
            isAdmin = true;
        }

        res.json({
            username: userFound.username,
            email: userFound.email,
            isAdmin: isAdmin,
        });
    } catch (error) {
        console.log(error);
        res.status(400).json({
            message: ['Error al iniciar sesión'],
        });
    }
}; // Fin de login

// funcion para cerrar la session
export const logout = (req, res) => {
    res.cookie('token', '', {
        expires: new Date(0),
    });
    return res.sendStatus(200);
};

// Función para el perfl de usuarios
export const profile = async (req, res) => {
    const userFound = await user.findById(req.user.id);

    if (!userFound) {
        return res.status(400).json({
            message: ['Usuario no encontrado'],
        });
    }

    // Obtener el rol del ususario y agregarlo a los datos del ususario
    const role = await Role.findById({ _id: userFound.role });
    if (!role) {
        return res.status(400).json({ message: ['El rol para el usuario no esta definido'] });
    }

    res.json({
        username: userFound.username,
        email: userFound.email,
        role: role.role,
    });
};
