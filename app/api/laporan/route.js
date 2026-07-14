// src/app/api/laporan/route.js
// API endpoint untuk data laporan penjualan & laba kotor

import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";

export async function GET(request) {
    try {
        const { Transactions } = await connectDB();

        const { searchParams } = new URL(request.url);
        const type = searchParams.get("type") || "penjualan"; // "penjualan" | "laba"
        const period = searchParams.get("period") || "bulan_ini";
        const startParam = searchParams.get("start");
        const endParam = searchParams.get("end");

        // --- Hitung rentang tanggal ---
        const now = new Date();
        let dateStart, dateEnd;

        if (period === "hari_ini") {
            dateStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
            dateEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        } else if (period === "minggu_ini") {
            const day = now.getDay();
            dateStart = new Date(now);
            dateStart.setDate(now.getDate() - (day === 0 ? 6 : day - 1));
            dateStart.setHours(0, 0, 0, 0);
            dateEnd = new Date(now);
            dateEnd.setHours(23, 59, 59, 999);
        } else if (period === "bulan_ini") {
            dateStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
            dateEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        } else if (period === "tahun_ini") {
            dateStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
            dateEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        } else if (period === "custom" && startParam && endParam) {
            dateStart = new Date(startParam + "T00:00:00");
            dateEnd = new Date(endParam + "T23:59:59");
        } else {
            dateStart = new Date(0);
            dateEnd = now;
        }

        // --- Ambil transaksi dalam rentang tanggal (pakai field "tanggal") ---
        const filter = {
            tanggal: { $gte: dateStart, $lte: dateEnd },
            status: { $ne: "batal" }, // exclude transaksi batal
        };

        const transactions = await Transactions.find(filter)
            .sort({ tanggal: -1 })
            .toArray();

        // Format tanggal untuk response
        const formatTanggal = (date) => {
            if (!date) return null;
            return new Date(date).toISOString();
        };

        if (type === "penjualan") {
            // --- Laporan Penjualan ---
            const totalTransaksi = transactions.length;
            const totalItem = transactions.reduce(
                (s, tx) => s + (tx.items?.reduce((si, item) => si + (item.qty || 0), 0) || 0),
                0
            );
            const totalPenjualan = transactions.reduce(
                (s, tx) => s + (tx.total || 0),
                0
            );

            // Flatten items untuk tabel detail per item
            const rows = [];
            for (const tx of transactions) {
                if (!tx.items || tx.items.length === 0) continue;
                for (const item of tx.items) {
                    rows.push({
                        _id: tx._id.toString(),
                        no_transaksi: tx.no_transaksi,
                        tanggal: formatTanggal(tx.tanggal),
                        kasir: tx.kasir || "Admin",
                        pelanggan: tx.pelanggan || "Umum",
                        id_produk: item.id_produk,
                        namaProduk: item.nama || "—",
                        berat: item.berat || 0,
                        qty: item.qty || 1,
                        harga: item.harga || 0,
                        subtotal: item.subtotal || 0,
                        metode_bayar: tx.metode_bayar || "tunai",
                    });
                }
            }

            return NextResponse.json({
                period,
                dateStart: formatTanggal(dateStart),
                dateEnd: formatTanggal(dateEnd),
                summary: { totalTransaksi, totalItem, totalPenjualan },
                transactions: rows,
            });
        }

        if (type === "laba") {
            // --- Laporan Laba Kotor ---
            const rows = [];
            for (const tx of transactions) {
                if (!tx.items || tx.items.length === 0) continue;
                for (const item of tx.items) {
                    const hargaPokok = item.harga_pokok || 0;
                    const hargaJual = item.harga || 0;
                    const qty = item.qty || 1;
                    const pendapatan = item.subtotal || hargaJual * qty;
                    const modal = hargaPokok * qty;
                    const laba = pendapatan - modal;

                    rows.push({
                        _id: tx._id.toString(),
                        no_transaksi: tx.no_transaksi,
                        tanggal: formatTanggal(tx.tanggal),
                        id_produk: item.id_produk,
                        namaProduk: item.nama || "—",
                        berat: item.berat || 0,
                        qty,
                        hargaPokok,
                        hargaJual,
                        modal,
                        pendapatan,
                        laba,
                    });
                }
            }

            const totalPendapatan = rows.reduce((s, r) => s + r.pendapatan, 0);
            const totalModal = rows.reduce((s, r) => s + r.modal, 0);
            const totalLaba = rows.reduce((s, r) => s + r.laba, 0);
            const marginKotor =
                totalPendapatan > 0
                    ? ((totalLaba / totalPendapatan) * 100).toFixed(2)
                    : "0.00";

            return NextResponse.json({
                period,
                dateStart: formatTanggal(dateStart),
                dateEnd: formatTanggal(dateEnd),
                summary: {
                    totalTransaksi: transactions.length,
                    totalPendapatan,
                    totalModal,
                    totalLaba,
                    marginKotor,
                },
                transactions: rows,
            });
        }

        return NextResponse.json({ error: "type tidak valid" }, { status: 400 });

    } catch (error) {
        console.error("Laporan API error:", error);
        return NextResponse.json(
            { error: "Terjadi kesalahan server", detail: error.message },
            { status: 500 }
        );
    }
}