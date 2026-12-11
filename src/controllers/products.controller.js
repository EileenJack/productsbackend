import Product from '../models/product.models.js';
import { v2 as cloudinary } from 'cloudinary';

// Función para obtener todos los productos, solon el usuario que inicio sesión
export const getProducts = async (req, res) => {
    try {
        const products = await Product.find({ user: req.user.id }).populate('user'); // Filtrar productos por el ID del usuario autenticado
        res.json(products);
    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: ['Error al obtener los productos'],
        });
    }
};

// Función para crear un producto
export const createProduct = async (req, res) => {
    try {
        const { name, price, quantity } = req.body;
        const newProduct = new Product({
            name,
            price,
            quantity,
            image: req.image, // url de cloudnunary
            user: req.user.id, // Asignar el ID del usuario autenticado al campo user
        });
        const savedProduct = await newProduct.save();
        res.json(savedProduct);
    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: ['Error al crear un producto'],
        });
    }
};

// Función para obtner un producto solo del usuario que inicio sesion
export const getProduct = async (req, res) => {
    try {
        const product = await Product.findOne({
            _id: req.params.id,
            user: req.user.id,
        }).populate('user');

        if (!product) {
            return res.status(404).json({
                message: ['Producto no encontrado'],
            });
        }

        res.json(product);
    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: ['Error al obtener el producto'],
        });
    }
};

// función para eliminar un producto
export const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ message: ['Producto no encontrado'] });
        }

        // extraer el nombre de la imagen
        // obtener la url de cloudinary
        const imageUrl = product.image;

        // nos quedamos con el ultimo parametro que tiene el nombre de la imagen
        const urlArray = imageUrl.split('/');

        // id de la imagen en cloudinary
        const image = urlArray[urlArray.length - 1];

        // Dividir el nombre de la imagen para quitar la extension
        const imageName = image.split('.')[0];

        const result = await cloudinary.uploader.destroy(imageName);

        if (result.result === 'ok') {
            // Si se eliminó la imagen, eliminamos el producto
            const deletedProduct = await Product.findByIdAndDelete(req.params.id);

            return res.json(deletedProduct);
        } else {
            // Si hay error al eliminar la imagen no borramos el producto
            return res.status(500).json({
                message: ['Error al eliminar la imagen del producto'],
            });
        }
    } catch (error) {
        console.log(error);
        res.status(500).json({
            message: ['Error al eliminar el producto'],
        });
    }
};

//Función para actualizar un producto sin actualizar la imagen
export const updateProductWithoutImage = async (req, res) => {
    try {
        const { name, price, quantity } = req.body;

        // Solo se actualizan name, price y quantity; la url de la imagen no cambia
        const updateProduct = await Product.findByIdAndUpdate(
            req.params.id,
            { $set: { name, price, quantity } },
            { new: true, runValidators: true },
        );

        if (!updateProduct)
            //No se encontró el producto
            return res.status(404).json({ message: ['Producto no encontrado'] });

        res.json(updateProduct);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al actualizar un producto'] });
    }
};

//Función para actualizar un producto actualizando la imagen
export const updateProductWithImage = async (req, res) => {
    try {
        //Comprobamos que exista el producto a actualizar en la bd
        const product = await Product.findById(req.params.id);
        if (!product)
            //No se encontró el producto
            return res.status(404).json({ message: ['Producto no encontrado'] });

        //Comprobamos que venga el nuevo archivo para actualizar
        if (!req.file) {
            return res.status(500).json({
                message: ['Error al actualizar un producto, no se encontró la imagen'],
            });
        }

        // elimiar la imagen anterior de cloudinary
        const imageUrl = product.image;
        const urlArray = imageUrl.split('/');
        const image = urlArray[urlArray.length - 1];
        const imageName = image.split('.')[0];

        const result = await cloudinary.uploader.destroy(imageName);
        if (result.result !== 'ok') {
            return res.status(500).json({
                message: ['Error al eliminar la imagen anterior del producto'],
            });
        }

        const dataProduct = {
            name: req.body.name,
            price: req.body.price,
            quantity: req.body.quantity,
            image: req.image, // url de cloudnunary
            user: req.user.id,
        };

        const updatedProduct = await Product.findByIdAndUpdate(req.params.id, dataProduct, {
            new: true,
        });

        res.json(updatedProduct);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al actualizar un producto'] });
    }
};
//Fin de updateProductWithImage

// obtener todos lo productos de todos los usuarios
export const getAllProducts = async (req, res) => {
    try {
        const products = await Product.find();
        res.json(products);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: ['Error al obtener todos los productos'] });
    }
}; // fin de obtener todos los productos
