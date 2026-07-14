"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

export default function LaporanPage() {
    const [transactions, setTransactions] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState("penjualan");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [now, setNow] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [bebanOperasional, setBebanOperasional] = useState(0);

    useEffect(() => {
        const currentDate = new Date();

        const firstDay = new Date(
            currentDate.getFullYear(),
            currentDate.getMonth(),
            1
        );

        setDateFrom(firstDay.toISOString().split("T")[0]);
        setDateTo(currentDate.toISOString().split("T")[0]);
        setNow(currentDate);

        const timer = setInterval(() => {
            setNow(new Date());
        }, 60000);

        return () => clearInterval(timer);
    }, []);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [txRes, prodRes] = await Promise.all([
                fetch("/api/transactions?scope=admin"),
                fetch("/api/products"),
            ]);
            const txData = await txRes.json();
            const prodData = await prodRes.json();
            setTransactions(Array.isArray(txData) ? txData : txData.transactions || []);
            setProducts(Array.isArray(prodData) ? prodData : prodData.products || []);
        } catch (e) {
            setError("Gagal memuat data. Periksa koneksi Anda.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const fmtDateHeader = (d) => d.toLocaleDateString("id-ID", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
    const fmtTime = (d) => d instanceof Date && !isNaN(d)
        ? d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
        : "—";
    const fmt = (n) => "Rp " + (n || 0).toLocaleString("id-ID");
    const fmtDate = (d) => d instanceof Date && !isNaN(d)
        ? d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
        : "—";

    // Normalisasi status PENGIRIMAN menjadi salah satu dari: diproses, dikirim, diterima, batal
    const normalizeStatus = (raw) => {
        const s = String(raw || "").trim().toLowerCase();
        if (["diterima", "selesai", "delivered", "completed", "sampai", "done"].includes(s)) return "diterima";
        if (["dikirim", "shipped", "shipping", "dalam pengiriman", "otw", "on the way"].includes(s)) return "dikirim";
        if (["batal", "cancelled", "canceled", "dibatalkan", "void", "gagal", "failed"].includes(s)) return "batal";
        if (["diproses", "pending", "processing", "menunggu", "baru"].includes(s)) return "diproses";
        if (!s) return "diproses"; // default: belum ada info pengiriman
        return "diproses";
    };

    const statusLabel = { diproses: "Diproses", dikirim: "Dikirim", diterima: "Diterima", batal: "Dibatalkan" };
    const statusColor = {
        diproses: { bg: "#fffbeb", text: "#d97706" },
        dikirim: { bg: "#eff6ff", text: "#1d4ed8" },
        diterima: { bg: "#ecfdf5", text: "#059669" },
        batal: { bg: "#fef2f2", text: "#dc2626" },
    };

    const StatusBadge = ({ status }) => {
        const c = statusColor[status] || statusColor.diproses;
        return (
            <span style={{
                padding: "3px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700,
                background: c.bg, color: c.text, whiteSpace: "nowrap"
            }}>
                {statusLabel[status] || "Diproses"}
            </span>
        );
    };

    const dateStart = dateFrom ? new Date(dateFrom + "T00:00:00") : new Date(0);
    const dateEnd = dateTo ? new Date(dateTo + "T23:59:59") : new Date();

    const filtered = transactions.filter((tx) => {
        const d = new Date(tx.tanggal || tx.createdAt || tx.date);
        return d >= dateStart && d <= dateEnd;
    });

    const productMap = {};
    products.forEach((p) => {
        productMap[p._id] = p;
        if (p.id_produk) productMap[p.id_produk] = p;
    });

    const expandedRows = [];
    filtered.forEach((tx) => {
        const tanggal = new Date(tx.tanggal || tx.createdAt || tx.date);
        const noTx = tx.no_transaksi || tx._id;
        const status = normalizeStatus(tx.status_pengiriman || tx.statusPengiriman || tx.status || tx.shipping_status);

        if (tx.items && tx.items.length > 0) {
            tx.items.forEach((item) => {
                const prod = productMap[item.id_produk] || {};
                const qty = Number(item.qty || item.jumlah || 1);
                const hargaJual = Number(item.harga || item.harga_jual || prod.harga || 0);
                const hargaPokok = Number(item.harga_pokok || item.hpp || prod.harga_pokok || 0);
                const pendapatan = Number(item.subtotal || hargaJual * qty);
                const modal = hargaPokok * qty;
                expandedRows.push({
                    _id: tx._id, no_transaksi: noTx, tanggal, status,
                    produkNama: item.nama || prod.nama || "—",
                    produkKode: item.id_produk || prod.id_produk || "—",
                    qty, hargaJual, hargaPokok, pendapatan, modal, laba: pendapatan - modal,
                });
            });
        } else {
            const hargaJual = Number(tx.harga || tx.total || 0);
            const hargaPokok = Number(tx.harga_pokok || tx.hpp || 0);
            const qty = Number(tx.qty || tx.jumlah || 1);
            const pendapatan = Number(tx.total || tx.totalHarga || hargaJual * qty);
            const modal = hargaPokok * qty;
            expandedRows.push({
                _id: tx._id, no_transaksi: noTx, tanggal, status,
                produkNama: tx.namaProduk || "—",
                produkKode: tx.kodeProduk || "—",
                qty, hargaJual, hargaPokok, pendapatan, modal, laba: pendapatan - modal,
            });
        }
    });

    // ---- SEARCH -----------------------------------------------------------
    // Cocokkan ke SEMUA kolom yang relevan: nama produk, kode produk, no. transaksi,
    // status, qty, harga, total, profit, dan tanggal (banyak format: "01 jul 2026",
    // "1/7/2026", "01/07/2026", "2026-07-01", "juli", "2026", jam, dll).
    // Query dipecah per kata dan dicocokkan dengan logika AND, supaya pencarian
    // multi-kata seperti "cincin 01 juli" atau "diterima 500000" tetap berhasil,
    // bukan hanya jika seluruh kalimat query cocok persis sebagai satu substring.
    const buildSearchHaystack = (r) => {
        const d = r.tanggal;
        const dateVariants = d instanceof Date && !isNaN(d) ? [
            fmtDate(d),                                                       // 01 Jul 2026
            fmtTime(d),                                                       // 14:05
            d.toLocaleDateString("id-ID"),                                    // 1/7/2026
            d.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" }), // 01/07/2026
            d.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "2-digit" }),  // 01/07/26
            d.toLocaleDateString("id-ID", { weekday: "long" }),                // Rabu
            d.toLocaleDateString("id-ID", { month: "long" }),                  // Juli
            d.toLocaleDateString("id-ID", { month: "short" }),                 // Jul
            d.toISOString().split("T")[0],                                     // 2026-07-01
            String(d.getFullYear()),                                           // 2026
            String(d.getDate()),                                               // 1 atau 24 dst
            String(d.getDate()).padStart(2, "0"),                              // 01, 24 dst
            String(d.getMonth() + 1),                                          // 7
            String(d.getMonth() + 1).padStart(2, "0"),                         // 07
        ] : [];

        return [
            r.produkNama,
            r.produkKode,
            r.no_transaksi,
            statusLabel[r.status] || "",
            String(r.qty),
            String(r.hargaJual),
            String(r.hargaPokok),
            String(r.pendapatan),
            String(r.laba),
            fmt(r.hargaJual),
            fmt(r.pendapatan),
            fmt(r.laba),
            fmt(r.hargaPokok),
            ...dateVariants,
        ].join(" | ").toLowerCase();
    };

    const qTerms = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const q = qTerms.join(" ");

    const searchedRows = qTerms.length
        ? expandedRows.filter((r) => {
            const hay = buildSearchHaystack(r);
            return qTerms.every((term) => hay.includes(term));
        })
        : expandedRows;
    // -------------------------------------------------------------------------

    const totalTransaksi = q
        ? new Set(searchedRows.map((r) => r.no_transaksi)).size
        : filtered.length;
    const totalItemTerjual = searchedRows.reduce((s, r) => s + r.qty, 0);
    const totalPenjualan = searchedRows.reduce((s, r) => s + r.pendapatan, 0);
    const totalModal = searchedRows.reduce((s, r) => s + r.modal, 0);
    const totalProfit = searchedRows.reduce((s, r) => s + r.laba, 0);
    const totalPendapatan = totalPenjualan;
    const totalLaba = totalProfit;
    const marginKotor = totalPendapatan > 0 ? ((totalLaba / totalPendapatan) * 100).toFixed(1) : "0.0";

    const perProduk = {};
    searchedRows.forEach((r) => {
        const key = r.produkKode !== "—" ? r.produkKode : r.produkNama;
        if (!perProduk[key]) {
            perProduk[key] = { nama: r.produkNama, kode: r.produkKode, jumlah: 0, pendapatan: 0, modal: 0, laba: 0 };
        }
        perProduk[key].jumlah += r.qty;
        perProduk[key].pendapatan += r.pendapatan;
        perProduk[key].modal += r.modal;
        perProduk[key].laba += r.laba;
    });
    const produkList = Object.values(perProduk).sort((a, b) => b.laba - a.laba);

    // ---- LAPORAN KEUANGAN ----------------------------------------------------
    // Pendapatan "bersih" mengeluarkan transaksi yang berstatus batal/dibatalkan,
    // supaya laporan keuangan tidak menghitung penjualan yang sebetulnya tidak jadi.
    const realizedRows = searchedRows.filter((r) => r.status !== "batal");
    const cancelledRows = searchedRows.filter((r) => r.status === "batal");

    const pendapatanBersih = realizedRows.reduce((s, r) => s + r.pendapatan, 0);
    const modalBersih = realizedRows.reduce((s, r) => s + r.modal, 0);
    const labaBersih = pendapatanBersih - modalBersih;
    const marginBersih = pendapatanBersih > 0 ? ((labaBersih / pendapatanBersih) * 100).toFixed(1) : "0.0";
    const nilaiDibatalkan = cancelledRows.reduce((s, r) => s + r.pendapatan, 0);
    const bebanNum = Number(bebanOperasional) || 0;
    const labaBersihSetelahBeban = labaBersih - bebanNum;
    const marginBersihSetelahBeban = pendapatanBersih > 0 ? ((labaBersihSetelahBeban / pendapatanBersih) * 100).toFixed(1) : "0.0";

    // Ringkasan per status pengiriman (jumlah transaksi unik & total nilai)
    const txStatusMap = {};
    searchedRows.forEach((r) => {
        if (!txStatusMap[r.no_transaksi]) {
            txStatusMap[r.no_transaksi] = { status: r.status, total: 0 };
        }
        txStatusMap[r.no_transaksi].total += r.pendapatan;
    });
    const statusBreakdown = { diproses: { count: 0, total: 0 }, dikirim: { count: 0, total: 0 }, diterima: { count: 0, total: 0 }, batal: { count: 0, total: 0 } };
    Object.values(txStatusMap).forEach((t) => {
        statusBreakdown[t.status].count += 1;
        statusBreakdown[t.status].total += t.total;
    });

    // ---------------------------------------------------------------------------

    const thStyle = (center) => ({
        padding: "12px 14px",
        textAlign: center ? "center" : "left",
        fontSize: 11, fontWeight: 700, color: "#6b7280",
        textTransform: "uppercase", letterSpacing: "0.04em",
        borderBottom: "1px solid #f3f4f6", whiteSpace: "nowrap",
        background: "#f9fafb",
    });

    return (
        <div style={{ minHeight: "100vh", background: "#f8f9fa", fontFamily: "Inter, sans-serif" }}>
            {/* Header */}
            <div style={{
                background: "#fff", borderBottom: "1px solid #e5e7eb",
                padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between"
            }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <Link href="/" style={{ color: "#6b7280", textDecoration: "none", fontSize: 14 }}>← Kembali</Link>
                    <div>
                        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#111827" }}>Laporan Toko Emas</h1>
                        <p style={{ margin: 0, fontSize: 13, color: "#6b7280" }}>Laporan penjualan, laba kotor & keuangan</p>
                    </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
                    <div style={{ textAlign: "right" }}>
                        <div style={{
                            fontSize: 20,
                            fontWeight: 800,
                            color: "#111827",
                            fontVariantNumeric: "tabular-nums"
                        }}>
                            {now ? fmtTime(now) : "--:--"}
                        </div>

                        <div style={{
                            fontSize: 12,
                            color: "#6b7280",
                            marginTop: 1
                        }}>
                            {now ? fmtDateHeader(now) : ""}
                        </div>
                    </div>
                    <Link href="/pesanan" style={{
                        background: "#eff6ff", color: "#1d4ed8", border: "none",
                        borderRadius: 8, padding: "8px 18px", fontSize: 14,
                        fontWeight: 600, cursor: "pointer", textDecoration: "none",
                        display: "inline-flex", alignItems: "center", gap: 6
                    }}>🚚 Proses Pengiriman</Link>
                    <button onClick={() => window.print()} style={{
                        background: "#10b981", color: "#fff", border: "none",
                        borderRadius: 8, padding: "8px 18px", fontSize: 14,
                        fontWeight: 600, cursor: "pointer"
                    }}>🖨️ Cetak</button>
                </div>
            </div>

            <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>

                {/* Filter Tanggal */}
                <div style={{
                    background: "#fff", borderRadius: 12, padding: "16px 20px", marginBottom: 20,
                    display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.07)"
                }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>📅 Tanggal Penjualan:</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                            style={{ border: "1.5px solid #d1d5db", borderRadius: 8, padding: "7px 12px", fontSize: 13, color: "#111827", outline: "none", cursor: "pointer" }} />
                        <span style={{ color: "#6b7280", fontWeight: 600 }}>—</span>
                        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                            style={{ border: "1.5px solid #d1d5db", borderRadius: 8, padding: "7px 12px", fontSize: 13, color: "#111827", outline: "none", cursor: "pointer" }} />
                    </div>
                </div>

                {/* Search */}
                <div style={{
                    background: "#fff", borderRadius: 12, padding: "12px 20px", marginBottom: 20,
                    display: "flex", alignItems: "center", gap: 10,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.07)"
                }}>
                    <span style={{ fontSize: 16 }}>🔍</span>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari apa saja: nama/kode produk, no. transaksi, tanggal, status, harga... (boleh beberapa kata)"
                        style={{
                            flex: 1, border: "1.5px solid #d1d5db", borderRadius: 8,
                            padding: "8px 12px", fontSize: 13, color: "#111827", outline: "none"
                        }}
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            style={{
                                border: "none", background: "#f3f4f6", color: "#6b7280",
                                borderRadius: 8, padding: "7px 12px", fontSize: 13,
                                cursor: "pointer", fontWeight: 600
                            }}
                        >
                            ✕ Hapus
                        </button>
                    )}
                </div>

                {/* Tabs */}
                <div style={{
                    display: "flex", gap: 2, marginBottom: 20,
                    background: "#e5e7eb", borderRadius: 10, padding: 4, width: "fit-content"
                }}>
                    {[["penjualan", "📊 Laporan Penjualan"], ["laba", "💰 Laporan Laba Kotor"], ["keuangan", "🧮 Laporan Keuangan"]].map(([tab, label]) => (
                        <button key={tab} onClick={() => setActiveTab(tab)} style={{
                            padding: "8px 22px", borderRadius: 8, border: "none", cursor: "pointer",
                            fontSize: 14, fontWeight: 600,
                            background: activeTab === tab ? "#fff" : "transparent",
                            color: activeTab === tab ? "#111827" : "#6b7280",
                            boxShadow: activeTab === tab ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                        }}>{label}</button>
                    ))}
                </div>

                {loading ? (
                    <div style={{ textAlign: "center", padding: 60, color: "#6b7280" }}>
                        <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
                        <p>Memuat data...</p>
                    </div>
                ) : error ? (
                    <div style={{ textAlign: "center", padding: 60, color: "#ef4444" }}>
                        <div style={{ fontSize: 32, marginBottom: 12 }}>⚠️</div>
                        <p>{error}</p>
                        <button onClick={fetchData} style={{ marginTop: 12, padding: "8px 20px", background: "#10b981", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>Coba Lagi</button>
                    </div>
                ) : activeTab === "penjualan" ? (
                    <>
                        {/* Summary Cards — 4 kartu termasuk Profit */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
                            {[
                                { label: "Total Transaksi", value: totalTransaksi, unit: "transaksi", color: "#3b82f6", icon: "🧾" },
                                { label: "Total Item Terjual", value: totalItemTerjual.toLocaleString("id-ID"), unit: "item/gram", color: "#8b5cf6", icon: "📦" },
                                { label: "Total Penjualan", value: fmt(totalPenjualan), color: "#10b981", icon: "💵" },
                                { label: "Total Profit", value: fmt(totalProfit), color: totalProfit >= 0 ? "#f59e0b" : "#ef4444", icon: "💰" },
                            ].map((c, i) => (
                                <div key={i} style={{
                                    background: "#fff", borderRadius: 12, padding: "20px 24px",
                                    boxShadow: "0 1px 4px rgba(0,0,0,0.07)", borderLeft: `4px solid ${c.color}`
                                }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                        <div>
                                            <p style={{ margin: 0, fontSize: 11, color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{c.label}</p>
                                            <p style={{ margin: "6px 0 0", fontSize: 22, fontWeight: 800, color: "#111827" }}>{c.value}</p>
                                            {c.unit && <p style={{ margin: 0, fontSize: 12, color: "#9ca3af" }}>{c.unit}</p>}
                                        </div>
                                        <span style={{ fontSize: 26 }}>{c.icon}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Tabel Penjualan — dengan kolom Harga Pokok, Harga Jual, Profit, Status */}
                        <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.07)", overflow: "hidden" }}>
                            <div style={{ padding: "18px 24px", borderBottom: "1px solid #f3f4f6" }}>
                                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#111827" }}>Rincian Penjualan</h2>
                                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b7280" }}>
                                    {totalTransaksi} transaksi · {searchedRows.length} item
                                </p>
                            </div>
                            {searchedRows.length === 0 ? (
                                <div style={{ textAlign: "center", padding: 48, color: "#9ca3af" }}>
                                    <div style={{ fontSize: 36, marginBottom: 8 }}>📭</div>
                                    <p style={{ margin: 0, fontWeight: 500 }}>
                                        {q ? "Tidak ditemukan hasil untuk pencarian ini" : "Tidak ada transaksi pada periode ini"}
                                    </p>
                                </div>
                            ) : (
                                <div style={{ overflowX: "auto" }}>
                                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                        <thead>
                                            <tr>
                                                <th style={thStyle(true)}>No</th>
                                                <th style={thStyle(false)}>Tanggal Penjualan</th>
                                                <th style={thStyle(false)}>No. Transaksi</th>
                                                <th style={thStyle(false)}>Kode Produk</th>
                                                <th style={thStyle(false)}>Nama Produk</th>
                                                <th style={thStyle(true)}>Qty</th>
                                                <th style={thStyle(false)}>Harga Pokok</th>
                                                <th style={thStyle(false)}>Harga Jual</th>
                                                <th style={thStyle(false)}>Total</th>
                                                <th style={thStyle(false)}>Profit</th>
                                                <th style={thStyle(true)}>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {searchedRows.map((row, i) => {
                                                const isProfit = row.laba >= 0;
                                                return (
                                                    <tr key={`${row._id}-${i}`} style={{ borderBottom: "1px solid #f9fafb" }}
                                                        onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                                                        onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                                                        <td style={{ padding: "12px 14px", textAlign: "center", fontSize: 13, color: "#9ca3af" }}>{i + 1}</td>
                                                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                                                            <div style={{ fontWeight: 700, color: "#111827", fontSize: 13 }}>{fmtDate(row.tanggal)}</div>
                                                            <div style={{ color: "#9ca3af", fontSize: 11, marginTop: 2 }}>{fmtTime(row.tanggal)}</div>
                                                        </td>
                                                        <td style={{ padding: "12px 14px", fontSize: 12, color: "#6b7280", whiteSpace: "nowrap" }}>{row.no_transaksi}</td>
                                                        <td style={{ padding: "12px 14px" }}>
                                                            <span style={{ background: "#eff6ff", color: "#1d4ed8", padding: "2px 8px", borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                                                                {row.produkKode}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: "12px 14px", fontSize: 13, fontWeight: 500, color: "#111827" }}>{row.produkNama}</td>
                                                        <td style={{ padding: "12px 14px", fontSize: 13, color: "#374151", textAlign: "center" }}>{row.qty}</td>
                                                        {/* Harga Pokok */}
                                                        <td style={{ padding: "12px 14px", fontSize: 13, color: "#f59e0b", fontWeight: 500 }}>
                                                            {fmt(row.hargaPokok)}
                                                        </td>
                                                        {/* Harga Jual */}
                                                        <td style={{ padding: "12px 14px", fontSize: 13, color: "#374151", fontWeight: 600 }}>
                                                            {fmt(row.hargaJual)}
                                                        </td>
                                                        {/* Total */}
                                                        <td style={{ padding: "12px 14px", fontSize: 13, fontWeight: 700, color: "#111827" }}>{fmt(row.pendapatan)}</td>
                                                        {/* Profit */}
                                                        <td style={{ padding: "12px 14px" }}>
                                                            <div style={{ fontWeight: 700, fontSize: 13, color: isProfit ? "#059669" : "#ef4444" }}>
                                                                {fmt(row.laba)}
                                                            </div>
                                                            <div style={{ fontSize: 10, color: isProfit ? "#6ee7b7" : "#fca5a5", marginTop: 1 }}>
                                                                {row.pendapatan > 0 ? ((row.laba / row.pendapatan) * 100).toFixed(1) + "%" : "0%"}
                                                            </div>
                                                        </td>
                                                        {/* Status */}
                                                        <td style={{ padding: "12px 14px", textAlign: "center" }}>
                                                            <StatusBadge status={row.status} />
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                        <tfoot>
                                            <tr style={{ background: "#f0fdf4" }}>
                                                <td colSpan={6} style={{ padding: "14px 16px", fontWeight: 700, color: "#047857", textAlign: "right", fontSize: 13 }}>TOTAL</td>
                                                <td style={{ padding: "14px 16px", fontWeight: 700, color: "#b45309", fontSize: 13 }}>{fmt(totalModal)}</td>
                                                <td style={{ padding: "14px 16px", fontSize: 13 }}></td>
                                                <td style={{ padding: "14px 16px", fontWeight: 800, color: "#047857", fontSize: 14 }}>{fmt(totalPenjualan)}</td>
                                                <td style={{ padding: "14px 16px", fontWeight: 800, color: totalProfit >= 0 ? "#047857" : "#dc2626", fontSize: 14 }}>{fmt(totalProfit)}</td>
                                                <td style={{ padding: "14px 16px" }}></td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            )}
                        </div>
                    </>
                ) : activeTab === "laba" ? (
                    <>
                        {/* Summary Cards Laba */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
                            {[
                                { label: "Total Pendapatan", value: fmt(totalPendapatan), color: "#3b82f6", icon: "💵" },
                                { label: "Total Modal (HPP)", value: fmt(totalModal), color: "#f59e0b", icon: "📦" },
                                { label: "Laba Kotor", value: fmt(totalLaba), color: "#10b981", icon: "💰" },
                                { label: "Margin Kotor", value: marginKotor + "%", color: "#8b5cf6", icon: "📈" },
                            ].map((c, i) => (
                                <div key={i} style={{
                                    background: "#fff", borderRadius: 12, padding: "18px 20px",
                                    boxShadow: "0 1px 4px rgba(0,0,0,0.07)", borderLeft: `4px solid ${c.color}`
                                }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                        <div>
                                            <p style={{ margin: 0, fontSize: 11, color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{c.label}</p>
                                            <p style={{ margin: "6px 0 0", fontSize: 20, fontWeight: 800, color: "#111827" }}>{c.value}</p>
                                        </div>
                                        <span style={{ fontSize: 24 }}>{c.icon}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Per Produk */}
                        <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.07)", overflow: "hidden", marginBottom: 24 }}>
                            <div style={{ padding: "18px 24px", borderBottom: "1px solid #f3f4f6" }}>
                                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#111827" }}>Laba Kotor per Produk</h2>
                                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b7280" }}>Urut dari laba tertinggi</p>
                            </div>
                            {produkList.length === 0 ? (
                                <div style={{ textAlign: "center", padding: 48, color: "#9ca3af" }}>
                                    <div style={{ fontSize: 36, marginBottom: 8 }}>📭</div>
                                    <p style={{ margin: 0, fontWeight: 500 }}>
                                        {q ? "Tidak ditemukan hasil untuk pencarian ini" : "Tidak ada data pada periode ini"}
                                    </p>
                                </div>
                            ) : (
                                <div style={{ overflowX: "auto" }}>
                                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                        <thead>
                                            <tr>
                                                {["No", "Kode", "Nama Produk", "Terjual", "Pendapatan", "Modal (HPP)", "Laba Kotor", "Margin"].map(h => (
                                                    <th key={h} style={thStyle(h === "No")}>{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {produkList.map((p, i) => {
                                                const margin = p.pendapatan > 0 ? ((p.laba / p.pendapatan) * 100).toFixed(1) : "0.0";
                                                const isPositive = p.laba >= 0;
                                                return (
                                                    <tr key={p.kode + i} style={{ borderBottom: "1px solid #f9fafb" }}
                                                        onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                                                        onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                                                        <td style={{ padding: "12px 16px", textAlign: "center", fontSize: 13, color: "#9ca3af" }}>{i + 1}</td>
                                                        <td style={{ padding: "12px 16px" }}>
                                                            <span style={{ background: "#eff6ff", color: "#1d4ed8", padding: "2px 8px", borderRadius: 4, fontSize: 12, fontWeight: 600 }}>{p.kode}</span>
                                                        </td>
                                                        <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 500, color: "#111827" }}>{p.nama}</td>
                                                        <td style={{ padding: "12px 16px", fontSize: 13, color: "#374151" }}>{p.jumlah} pcs</td>
                                                        <td style={{ padding: "12px 16px", fontSize: 13, color: "#374151" }}>{fmt(p.pendapatan)}</td>
                                                        <td style={{ padding: "12px 16px", fontSize: 13, color: "#f59e0b", fontWeight: 500 }}>{fmt(p.modal)}</td>
                                                        <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 700, color: isPositive ? "#059669" : "#ef4444" }}>{fmt(p.laba)}</td>
                                                        <td style={{ padding: "12px 16px" }}>
                                                            <span style={{
                                                                padding: "3px 8px", borderRadius: 12, fontSize: 12, fontWeight: 700,
                                                                background: isPositive ? "#ecfdf5" : "#fef2f2",
                                                                color: isPositive ? "#059669" : "#ef4444"
                                                            }}>{margin}%</span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                        <tfoot>
                                            <tr style={{ background: "#ecfdf5" }}>
                                                <td colSpan={4} style={{ padding: "14px 16px", fontWeight: 700, color: "#047857", textAlign: "right", fontSize: 13 }}>TOTAL</td>
                                                <td style={{ padding: "14px 16px", fontWeight: 700, color: "#047857" }}>{fmt(totalPendapatan)}</td>
                                                <td style={{ padding: "14px 16px", fontWeight: 700, color: "#b45309" }}>{fmt(totalModal)}</td>
                                                <td style={{ padding: "14px 16px", fontWeight: 800, color: "#047857" }}>{fmt(totalLaba)}</td>
                                                <td style={{ padding: "14px 16px" }}>
                                                    <span style={{ padding: "3px 8px", borderRadius: 12, fontSize: 12, fontWeight: 700, background: "#ecfdf5", color: "#059669" }}>{marginKotor}%</span>
                                                </td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* Detail per Transaksi */}
                        <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.07)", overflow: "hidden" }}>
                            <div style={{ padding: "18px 24px", borderBottom: "1px solid #f3f4f6" }}>
                                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#111827" }}>Detail Laba per Transaksi</h2>
                                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b7280" }}>{searchedRows.length} item dari {totalTransaksi} transaksi</p>
                            </div>
                            {searchedRows.length === 0 ? (
                                <div style={{ textAlign: "center", padding: 48, color: "#9ca3af" }}>
                                    <div style={{ fontSize: 36, marginBottom: 8 }}>📭</div>
                                    <p style={{ margin: 0 }}>{q ? "Tidak ditemukan hasil untuk pencarian ini" : "Tidak ada transaksi"}</p>
                                </div>
                            ) : (
                                <div style={{ overflowX: "auto" }}>
                                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                        <thead>
                                            <tr>
                                                {["No", "Tanggal Penjualan", "No. Transaksi", "Produk", "Qty", "H. Pokok", "H. Jual", "Modal", "Pendapatan", "Laba", "Status"].map(h => (
                                                    <th key={h} style={thStyle(["No", "Qty", "Status"].includes(h))}>{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {searchedRows.map((row, i) => (
                                                <tr key={`${row._id}-${i}`} style={{ borderBottom: "1px solid #f9fafb" }}
                                                    onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                                                    onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                                                    <td style={{ padding: "11px 14px", textAlign: "center", fontSize: 12, color: "#9ca3af" }}>{i + 1}</td>
                                                    <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                                                        <div style={{ fontWeight: 700, color: "#111827", fontSize: 13 }}>{fmtDate(row.tanggal)}</div>
                                                        <div style={{ color: "#9ca3af", fontSize: 11, marginTop: 2 }}>{fmtTime(row.tanggal)}</div>
                                                    </td>
                                                    <td style={{ padding: "11px 14px", fontSize: 11, color: "#6b7280", whiteSpace: "nowrap" }}>{row.no_transaksi}</td>
                                                    <td style={{ padding: "11px 14px", fontSize: 12, fontWeight: 500, color: "#111827" }}>{row.produkNama}</td>
                                                    <td style={{ padding: "11px 14px", fontSize: 12, color: "#374151", textAlign: "center" }}>{row.qty}</td>
                                                    <td style={{ padding: "11px 14px", fontSize: 12, color: "#f59e0b" }}>{fmt(row.hargaPokok)}</td>
                                                    <td style={{ padding: "11px 14px", fontSize: 12, color: "#374151" }}>{fmt(row.hargaJual)}</td>
                                                    <td style={{ padding: "11px 14px", fontSize: 12, color: "#b45309" }}>{fmt(row.modal)}</td>
                                                    <td style={{ padding: "11px 14px", fontSize: 12, color: "#374151" }}>{fmt(row.pendapatan)}</td>
                                                    <td style={{ padding: "11px 14px", fontSize: 13, fontWeight: 700, color: row.laba >= 0 ? "#059669" : "#ef4444" }}>{fmt(row.laba)}</td>
                                                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                                                        <StatusBadge status={row.status} />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <>
                        {/* ================= LAPORAN KEUANGAN ================= */}

                        {/* Ringkasan laba rugi */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 20 }}>
                            {[
                                { label: "Pendapatan Bersih", sub: "(tidak termasuk transaksi batal)", value: fmt(pendapatanBersih), color: "#3b82f6", icon: "💵" },
                                { label: "Modal / HPP", value: fmt(modalBersih), color: "#f59e0b", icon: "📦" },
                                { label: "Laba Kotor Bersih", value: fmt(labaBersih), color: labaBersih >= 0 ? "#10b981" : "#ef4444", icon: "💰" },
                                { label: "Margin Bersih", value: marginBersih + "%", color: "#8b5cf6", icon: "📈" },
                            ].map((c, i) => (
                                <div key={i} style={{
                                    background: "#fff", borderRadius: 12, padding: "18px 20px",
                                    boxShadow: "0 1px 4px rgba(0,0,0,0.07)", borderLeft: `4px solid ${c.color}`
                                }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                        <div>
                                            <p style={{ margin: 0, fontSize: 11, color: "#6b7280", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{c.label}</p>
                                            <p style={{ margin: "6px 0 0", fontSize: 20, fontWeight: 800, color: "#111827" }}>{c.value}</p>
                                            {c.sub && <p style={{ margin: "2px 0 0", fontSize: 10, color: "#9ca3af" }}>{c.sub}</p>}
                                        </div>
                                        <span style={{ fontSize: 24 }}>{c.icon}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Laporan Laba Rugi — versi rapi ala laporan keuangan resmi */}
                        <div style={{
                            background: "#fff", borderRadius: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.07)",
                            marginBottom: 24, overflow: "hidden"
                        }}>
                            {/* Kop laporan */}
                            <div style={{
                                padding: "20px 28px", borderBottom: "2px solid #111827",
                                display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 8
                            }}>
                                <div>
                                    <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#111827", letterSpacing: "0.01em" }}>
                                        LAPORAN LABA RUGI
                                    </h2>
                                    <p style={{ margin: "3px 0 0", fontSize: 12, color: "#6b7280" }}>Toko Emas</p>
                                </div>
                                <p style={{ margin: 0, fontSize: 12, color: "#6b7280", fontWeight: 600 }}>
                                    Periode {fmtDate(dateStart)} – {fmtDate(dateEnd)}
                                </p>
                            </div>

                            <div style={{ padding: "20px 28px" }}>
                                <div style={{ display: "flex", flexDirection: "column", maxWidth: 560 }}>
                                    <p style={{ margin: "0 0 4px", fontSize: 10, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                                        Pendapatan
                                    </p>
                                    <Row label="Pendapatan Bersih" value={fmt(pendapatanBersih)} bold percent="100.0" />

                                    <p style={{ margin: "16px 0 4px", fontSize: 10, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                                        Beban Langsung
                                    </p>
                                    <Row
                                        label="Harga Pokok Penjualan (HPP)"
                                        value={"(" + fmt(modalBersih) + ")"}
                                        valueColor="#b45309"
                                        percent={pendapatanBersih > 0 ? ((modalBersih / pendapatanBersih) * 100).toFixed(1) : "0.0"}
                                    />

                                    <Row
                                        label="Laba Kotor"
                                        value={fmt(labaBersih)}
                                        bold big isTotal
                                        valueColor={labaBersih >= 0 ? "#059669" : "#dc2626"}
                                        percent={marginBersih}
                                    />

                                    <p style={{ margin: "20px 0 4px", fontSize: 10, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                                        Beban Operasional
                                    </p>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 0" }}>
                                        <span style={{ fontSize: 13, color: "#4b5563" }}>Beban Operasional (opsional)</span>
                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                            <span style={{ fontSize: 13, color: "#9ca3af" }}>Rp</span>
                                            <input
                                                type="number"
                                                min="0"
                                                value={bebanOperasional}
                                                onChange={(e) => setBebanOperasional(e.target.value)}
                                                placeholder="0"
                                                style={{
                                                    width: 130, border: "1.5px solid #d1d5db", borderRadius: 8,
                                                    padding: "6px 10px", fontSize: 13, color: "#111827", outline: "none", textAlign: "right"
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <Row
                                        label="LABA BERSIH"
                                        value={fmt(labaBersihSetelahBeban)}
                                        bold big isTotal
                                        valueColor={labaBersihSetelahBeban >= 0 ? "#059669" : "#dc2626"}
                                        percent={marginBersihSetelahBeban}
                                    />
                                </div>

                                {nilaiDibatalkan > 0 && (
                                    <p style={{ marginTop: 18, fontSize: 12, color: "#dc2626", background: "#fef2f2", padding: "8px 12px", borderRadius: 8 }}>
                                        ⚠️ {fmt(nilaiDibatalkan)} dari transaksi berstatus <strong>Dibatalkan</strong> tidak dihitung sebagai pendapatan.
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Ringkasan per Status Pengiriman */}
                        <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.07)", padding: "20px 24px", marginBottom: 24 }}>
                            <h2 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 700, color: "#111827" }}>Ringkasan per Status Pengiriman</h2>
                            <p style={{ margin: "0 0 16px", fontSize: 12, color: "#6b7280" }}>Membantu melihat berapa nilai transaksi yang masih diproses/dikirim vs sudah diterima vs batal</p>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                                {Object.entries(statusBreakdown).map(([key, v]) => {
                                    const c = statusColor[key];
                                    return (
                                        <div key={key} style={{ background: c.bg, borderRadius: 10, padding: "14px 16px" }}>
                                            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: c.text }}>{statusLabel[key]}</p>
                                            <p style={{ margin: "6px 0 0", fontSize: 17, fontWeight: 800, color: "#111827" }}>{v.count} transaksi</p>
                                            <p style={{ margin: "2px 0 0", fontSize: 12, color: "#6b7280" }}>{fmt(v.total)}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                    </>
                )}
            </div>

        </div>
    );
}

function Row({ label, value, bold, big, valueColor, percent, isTotal }) {
    return (
        <div style={{
            display: "flex", alignItems: "baseline", justifyContent: "space-between",
            padding: isTotal ? "10px 0" : "6px 0",
            borderTop: isTotal ? "2px solid #111827" : "none",
        }}>
            <span style={{
                fontSize: big ? 15 : 13,
                fontWeight: bold ? 700 : 400,
                color: bold ? "#111827" : "#4b5563",
            }}>{label}</span>
            <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
                {percent !== undefined && (
                    <span style={{ fontSize: 11, color: "#9ca3af", fontVariantNumeric: "tabular-nums", minWidth: 42, textAlign: "right" }}>
                        {percent}%
                    </span>
                )}
                <span style={{
                    fontSize: big ? 19 : 14,
                    fontWeight: bold ? 800 : 600,
                    color: valueColor || "#111827",
                    fontVariantNumeric: "tabular-nums",
                    minWidth: 130, textAlign: "right",
                }}>{value}</span>
            </div>
        </div>
    );
}