import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
    nama: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    noHp: { type: String, default: '' },
    password: { type: String, required: true },
    role: { type: String, enum: ['pelanggan', 'admin'], default: 'pelanggan' },
}, { timestamps: true });

const User = mongoose.models.User || mongoose.model('User', UserSchema);

export default User;