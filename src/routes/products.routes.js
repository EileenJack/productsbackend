import { Router } from 'express';
import { authRequired } from '../middlewares/validateToken.js';
import {
    getProducts,
    createProduct,
    getProduct,
    deleteProduct,
    updateProductWithoutImage,
    updateProductWithImage,
    getAllProducts,
} from '../controllers/products.controller.js';

// importar el validation schemma
import { validateSchema } from '../middlewares/validateSchema.js';

// imprortar el schema de productos
import { productSchema, productUpdateSchema } from '../schemas/product.schemas.js';

// importar el middleware de uploadImage a cloudinary
import { uploadToCloudinary } from '../middlewares/uploadImage.js';

// Middlwewaer para el administrador
import { isAdmin } from '../middlewares/isAdmin.js';

// Importar el middle para validar los id
import { validateId } from '../middlewares/validateId.js';

const router = Router();

// Ruta para obtener todos los productos para la compra
// (debe ir antes de /products/:id para que no se tome 'getallproducts' como un id)
router.get('/products/getallproducts', authRequired, getAllProducts);

// Ruta para obtener toodos los productos
router.get('/products', authRequired, isAdmin, getProducts);

// ruat apara crear un producto con validacion de schema y subida de imagen a cloudinary
router.post(
    '/products',
    authRequired,
    isAdmin,
    uploadToCloudinary,
    validateSchema(productSchema),
    createProduct,
);

// Ruta para obtener un producto
router.get('/products/:id', authRequired, validateId(), isAdmin, getProduct);

// Ruta para eliminar un producto
router.delete('/products/:id', authRequired, validateId(), isAdmin, deleteProduct);

// Ruta para actualizar un producto sin imagen
router.put(
    '/products/:id',
    authRequired,
    validateId(),
    isAdmin,
    validateSchema(productUpdateSchema),
    updateProductWithoutImage,
);

// Ruta para actualizar un producto con imagen
router.put(
    '/products/updatewithimage/:id',
    authRequired,
    validateId(),
    isAdmin,
    uploadToCloudinary,
    validateSchema(productSchema),
    updateProductWithImage,
);

export default router;
