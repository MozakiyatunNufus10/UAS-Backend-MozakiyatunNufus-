// app/api/transactions/route.js

import { connectDB } from "@/lib/mongodb";
import { NextResponse } from "next/server";

// ─── POST: Simpan transaksi baru ─────────────────────────────────────────────
export async function POST(req) {
    try {
        const { Transactions, Products } = await connectDB();
        const body = await req.json();

        console.log("BODY MASUK:", body);

        // Validasi items
        if (!body.items || body.items.length === 0) {
            return NextResponse.json({ error: "Items tidak boleh kosong" }, { status: 400 });
        }

        const no_transaksi = body.no_transaksi || "TRX-" + Date.now();

        const data = {
            no_transaksi,
            tanggal: new Date(),
            kasir: body.kasir || "Admin",
            pelanggan: body.pelanggan || "Umum",
            items: body.items || [],

            subtotal: Number(body.subtotal) || 0,
            diskon: Number(body.diskon) || 0,
            total: Number(body.total) || 0,
            bayar: Number(body.bayar) || 0,
            kembalian: Number(body.kembalian) || 0,

            metode_bayar: body.metode_bayar || "tunai",

            // status pembayaran
            status: "lunas",

            // TAMBAHKAN INI
            status_pengiriman: "diproses",
            kurir: "",
            no_resi: "",
            catatan_pengiriman: "",

            catatan: body.catatan || "",

            createdAt: new Date(),
            updatedAt: new Date(),
        };

        // ✅ Kurangi stok produk
        for (const item of data.items) {
            await Products.updateOne(
                { id_produk: item.id_produk },
                { $inc: { stok: -item.qty } }
            );
        }

        const result = await Transactions.insertOne(data);

        return NextResponse.json(
            { success: true, _id: result.insertedId.toString(), no_transaksi },
            { status: 201 }
        );
    } catch (error) {
        console.log("ERROR DB:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// ─── GET: Ambil semua transaksi ──────────────────────────────────────────────
export async function GET(req) {
    try {
        const { Transactions } = await connectDB();

        const { searchParams } = new URL(req.url);
        const from = searchParams.get("from");   // "2025-01-01"
        const to = searchParams.get("to");
        const status = searchParams.get("status");

        const filter = {};
        if (from || to) {
            filter.tanggal = {};
            if (from) filter.tanggal.$gte = new Date(from);
            if (to) {
                const toDate = new Date(to);
                toDate.setHours(23, 59, 59, 999);
                filter.tanggal.$lte = toDate;
            }
        }
        if (status) filter.status = status;

        const data = await Transactions.find(filter)
            .sort({ tanggal: -1 })
            .toArray();

        const serialized = data.map(t => ({ ...t, _id: t._id.toString() }));

        return NextResponse.json(serialized);
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}