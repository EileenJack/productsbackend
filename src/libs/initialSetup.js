import Role from '../models/roles.models.js';
import User from '../models/user.models.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { connectDB } from '../db.js';

export const initialSetup = async () => {
    try {
        // Configuracion de las variables de entorno
        dotenv.config();

        // Nos conectamos a la db
        await connectDB();

        const roleAdmin = process.env.SETUP_ROLE_ADMIN;
        const roleUser = process.env.SETUP_ROLE_USER;

        // Buscamos si existen los roles en la base de datos
        let roleAdminDB = await Role.findOne({ role: roleAdmin });
        let roleUserDB = await Role.findOne({ role: roleUser });

        // Creamos el rol de administrador si no existe
        if (!roleAdminDB) {
            console.log('Creando rol administrador');
            roleAdminDB = await new Role({ role: roleAdmin }).save();
        }

        // Creamos el rol de usuario si no existe
        if (!roleUserDB) {
            console.log('Creando rol de usuario');
            roleUserDB = await new Role({ role: roleUser }).save();
        }

        // Importar los datos del usuario administrador definidos en .env
        const setupAdminName = process.env.SETUP_ADMIN_USERNAME;
        const setupPwd = process.env.SETUP_ADMIN_PWD;
        const setupEmail = process.env.SETUP_ADMIN_EMAIL;

        // Buscar si existe el usuario administrador
        const userAdmin = await User.findOne({
            username: setupAdminName,
        });

        if (!userAdmin) {
            console.log('Creando usuario administrador');

            const passwordAdmin = await bcrypt.hash(setupPwd, 10);

            const newUserAdmin = new User({
                username: setupAdminName,
                email: setupEmail,
                password: passwordAdmin,
                role: roleAdminDB._id,
            });

            await newUserAdmin.save();
        }

        console.log('Roles y usuarios inicializados correctamente');

        process.exit(0);
    } catch (error) {
        console.log(error);
        console.log('Error al iniciar los roles de usuario');
        process.exit(1);
    }
};

// Ejecutamos la configuracion inicial
initialSetup();
