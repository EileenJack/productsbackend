import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';

const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
    }, // Limit file size to 5MB
}).single('image');

// midelware to upload image to cloudinary
export const uploadToCloudinary = async (req, res, next) => {
    // tipos de archivos permitidos a cloudinary
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    upload(req, res, async (err) => {
        try {
            if (err) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return res
                        .status(400)
                        .json({ message: ['El tamaño del archivo es demasiado grande'] });
                } else {
                    return res.status(400).json({ message: ['Error al subir la imagen'] });
                }
            } // fin if err

            if (!req.file) {
                // multer no pudo subir la imagen
                return res.status(400).json({ message: ['No se encontro la imagen'] });
            }

            // obtener el tipo de Mime del archivo que envia el cliente de los primeros bytes del archivo
            // para protegerlo de una falsificacion de imagen

            const realType = await fileTypeFromBuffer(req.file.buffer);

            if (!realType || !allowedMimes.includes(realType.mime)) {
                // Si no esta en los tipos de archivos no permitidos
                return res
                    .status(400)
                    .json({ message: ['Tipo de archivo no permitido (solo jpg, png, webp)'] });
            }

            // Reconstruir la imagen con sharp eliminando cualquier script oculto
            const cleanImage = await sharp(req.file.buffer, { limitInputPixels: 4096 * 4096 })
                .rotate()
                .toBuffer();

            // Convertir la imagen limpia a base64 para enviarla a cloudinary
            const base64Image = cleanImage.toString('base64');
            const dataUri = 'data:' + realType.mime + ';base64,' + base64Image;

            // Subir la imagen a cloudinary
            const uploadResponse = await cloudinary.uploader.upload(dataUri, {
                resource_type: 'image',
                allowed_formats: ['jpg', 'png', 'webp'],
            });

            // Cloudinary devuelve la URL de la imagen en secureURL
            req.image = uploadResponse.secure_url;

            // si no hubo ningun error en el tipo de imagen o al recontruirla, se ejecuta el next() para continuar con la siguiente funcion del middleware

            next();
        } catch (error) {
            console.log(error);
            return res.status(400).json({ message: ['No se pudo subir la imagen'] });
        } // fin del catchs
    }); // fin del upload
}; // Fin del Upload to cloudinary
