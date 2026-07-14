import mongoose from 'mongoose';

const ItemSchema = new mongoose.Schema({
    id_produk: { type: String, required: true },
    nama: { type: String, required: true },
    harga: { type: Number, required: true },
    harga_pokok: { type: Number, default: 0 },
    berat: { type: Number, default: 0 },
    qty: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true },
});

const TransactionSchema = new mongoose.Schema({
    no_transaksi: { type: String, required: true, unique: true },
    tanggal: { type: Date, default: Date.now },
    kasir: { type: String, default: 'Admin' },
    pelanggan: { type: String, default: 'Umum' },
    items: [ItemSchema],
    subtotal: { type: Number, required: true },
    diskon: { type: Number, default: 0 },
    total: { type: Number, required: true },
    bayar: { type: Number, required: true },
    kembalian: { type: Number, default: 0 },
    metode_bayar: {
        type: String,
        enum: ['tunai', 'transfer', 'qris', 'kartu'],
        default: 'tunai',
    },
    status: {
        type: String,
        enum: ['lunas', 'pending', 'batal'],
        default: 'lunas',
    },
    catatan: { type: String, default: '' },
}, { timestamps: true });

const Transaction =
    mongoose.models.Transaction ||
    mongoose.model('Transaction', TransactionSchema);

export default Transaction;