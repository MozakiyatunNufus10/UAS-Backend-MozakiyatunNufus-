import { connectDB } from "@/lib/mongodb";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";

// GET transaksi by ID
export async function GET(req, { params }) {
    try {
        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        const { Transactions } = await connectDB();
        const data = await Transactions.findOne({ _id: new ObjectId(id) });

        if (!data) {
            return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
        }

        return NextResponse.json({ ...data, _id: data._id.toString() });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

const VALID_PAYMENT_STATUS = ["lunas", "pending", "batal"];
const VALID_SHIPPING_STATUS = ["diproses", "dikirim", "diterima", "batal"];

export async function PATCH(req, { params }) {
    try {
        const { id } = await params;
        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        const { Transactions, Products } = await connectDB();
        const body = await req.json();
        const { status, status_pengiriman, kurir, no_resi, catatan_pengiriman } = body;

        const updateFields = { updatedAt: new Date() };

        // ---- Status pembayaran (fitur lama, tidak diubah perilakunya) ----
        if (status !== undefined) {
            if (!VALID_PAYMENT_STATUS.includes(status)) {
                return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });
            }
            updateFields.status = status;

            // Kalau dibatalkan, kembalikan stok
            if (status === "batal") {
                const trx = await Transactions.findOne({ _id: new ObjectId(id) });
                if (trx && trx.status !== "batal") {
                    for (const item of (trx.items || [])) {
                        await Products.updateOne(
                            { id_produk: item.id_produk },
                            { $inc: { stok: item.qty } }
                        );
                    }
                }
            }
        }

        // ---- Status pengiriman (fitur baru) ----
        if (status_pengiriman !== undefined) {
            if (!VALID_SHIPPING_STATUS.includes(status_pengiriman)) {
                return NextResponse.json({ error: "Status pengiriman tidak valid" }, { status: 400 });
            }
            updateFields.status_pengiriman = status_pengiriman;
        }
        if (kurir !== undefined) updateFields.kurir = kurir;
        if (no_resi !== undefined) updateFields.no_resi = no_resi;
        if (catatan_pengiriman !== undefined) updateFields.catatan_pengiriman = catatan_pengiriman;

        if (Object.keys(updateFields).length === 1) {
            return NextResponse.json({ error: "Tidak ada data untuk diupdate" }, { status: 400 });
        }

        await Transactions.updateOne(
            { _id: new ObjectId(id) },
            { $set: updateFields }
        );

        return NextResponse.json({ message: "Berhasil diupdate", updated: updateFields });
    } catch (err) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}