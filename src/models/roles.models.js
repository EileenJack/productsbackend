import mongoose from 'mongoose';

const roleSchema = new mongoose.Schema({
    role: {
        type: String,
        required: true,
        unique: true,
    },
}); // Fin de roleSchema

export default mongoose.model('Role', roleSchema);
