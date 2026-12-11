const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export const isObjectId = (valor) => typeof valor === 'string' && OBJECT_ID_REGEX.test(valor);

// Valida id, userid...
export const validateId =
    (param = 'id') =>
    (req, res, next) => {
        if (!isObjectId(req.params[param])) {
            return res.status(400).json({ message: ['ID inválido'] });
        }

        next();
    };
