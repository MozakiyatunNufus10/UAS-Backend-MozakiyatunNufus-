"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";

/**
 * Halaman Admin — Pesanan (Orders)
 * -----------------------------------------------------------------------
 * ASUMSI BACKEND (sesuaikan kalau berbeda dengan proyek Anda):
 *   - GET  /api/transactions            -> daftar pesanan (sama seperti halaman Laporan)
 *   - GET  /api/products                -> daftar produk (untuk mapping nama/kode)
 *   - PATCH /api/transactions/:id       -> update pengiriman, body:
 *         {
 *           status_pengiriman: "diproses" | "dikirim" | "diterima" | "batal",
 *           kurir: string,
 *           no_resi: string,
 *           catatan_pengiriman: string
 *         }
 *     Kalau endpoint/nama field Anda beda (misal PUT, /api/orders/:id, dst),
 *     tinggal ubah fungsi `submitPengiriman` di bawah.
 * -----------------------------------------------------------------------
 */
export default function PesananPage() {
    const [transactions, setTransactions] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("semua");

    // modal buat/update pengiriman
    const [modalTx, setModalTx] = useState(null); // transaksi yang sedang diedit
    const [form, setForm] = useState({ status: "diproses", kurir: "", no_resi: "", catatan: "" });
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [toast, setToast] = useState(null);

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
            setError("Gagal memuat data pesanan. Periksa koneksi Anda.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(t);
    }, [toast]);

    const fmt = (n) => "Rp " + (n || 0).toLocaleString("id-ID");
    const fmtDate = (d) => d instanceof Date && !isNaN(d)
        ? d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
        : "—";
    const fmtTime = (d) => d instanceof Date && !isNaN(d)
        ? d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
        : "—";

    const normalizeStatus = (raw) => {
        const s = String(raw || "").trim().toLowerCase();
        if (["diterima", "selesai", "delivered", "completed", "sampai", "done"].includes(s)) return "diterima";
        if (["dikirim", "shipped", "shipping", "dalam pengiriman", "otw", "on the way"].includes(s)) return "dikirim";
        if (["batal", "cancelled", "canceled", "dibatalkan", "void", "gagal", "failed"].includes(s)) return "batal";
        if (["diproses", "pending", "processing", "menunggu", "baru"].includes(s)) return "diproses";
        if (!s) return "diproses";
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

    const productMap = useMemo(() => {
        const m = {};
        products.forEach((p) => {
            m[p._id] = p;
            if (p.id_produk) m[p.id_produk] = p;
        });
        return m;
    }, [products]);

    // Bentuk data pesanan siap-pakai dari transaksi mentah
    const orders = useMemo(() => {
        return transactions.map((tx) => {
            const tanggal = new Date(tx.tanggal || tx.createdAt || tx.date);
            const status = normalizeStatus(tx.status_pengiriman || tx.statusPengiriman || tx.status || tx.shipping_status);
            const items = (tx.items && tx.items.length > 0) ? tx.items.map((item) => {
                const prod = productMap[item.id_produk] || {};
                return {
                    nama: item.nama || prod.nama || "—",
                    kode: item.id_produk || prod.id_produk || "—",
                    qty: Number(item.qty || item.jumlah || 1),
                };
            }) : [{
                nama: tx.namaProduk || "—",
                kode: tx.kodeProduk || "—",
                qty: Number(tx.qty || tx.jumlah || 1),
            }];
            const total = tx.items && tx.items.length > 0
                ? tx.items.reduce((s, it) => s + Number(it.subtotal || (Number(it.harga || it.harga_jual || 0) * Number(it.qty || it.jumlah || 1))), 0)
                : Number(tx.total || tx.totalHarga || tx.harga || 0);

            return {
                _id: tx._id,
                no_transaksi: tx.no_transaksi || tx._id,
                pelanggan: tx.nama_pelanggan || tx.customer || tx.pelanggan || tx.nama_customer || "—",
                telepon: tx.telepon || tx.phone || tx.no_hp || "",
                alamat: tx.alamat || tx.address || "",
                tanggal, status, items, total,
                kurir: tx.kurir || "",
                no_resi: tx.no_resi || tx.resi || "",
                catatan: tx.catatan_pengiriman || tx.catatan || "",
            };
        }).sort((a, b) => b.tanggal - a.tanggal);
    }, [transactions, productMap]);

    const q = searchQuery.trim().toLowerCase();
    const qTerms = q.split(/\s+/).filter(Boolean);
    const filteredOrders = orders.filter((o) => {
        if (statusFilter !== "semua" && o.status !== statusFilter) return false;
        if (!qTerms.length) return true;
        const hay = [
            o.no_transaksi, o.pelanggan, o.telepon, o.alamat, o.kurir, o.no_resi,
            statusLabel[o.status], String(o.total), fmt(o.total),
            ...o.items.map((it) => it.nama + " " + it.kode),
            fmtDate(o.tanggal),
        ].join(" | ").toLowerCase();
        return qTerms.every((t) => hay.includes(t));
    });

    const counts = { semua: orders.length, diproses: 0, dikirim: 0, diterima: 0, batal: 0 };
    orders.forEach((o) => { counts[o.status] += 1; });

    const openModal = (order) => {
        setModalTx(order);
        setSaveError(null);
        setForm({
            status: order.status === "batal" ? "diproses" : (order.status === "diproses" ? "dikirim" : order.status),
            kurir: order.kurir || "",
            no_resi: order.no_resi || "",
            catatan: order.catatan || "",
        });
    };
    const closeModal = () => { if (!saving) { setModalTx(null); setSaveError(null); } };

    // Ambil pesan error paling informatif dari response (banyak API balikin JSON
    // seperti { message: "..." } atau { error: "..." } yang menjelaskan field mana yang salah)
    const extractErrorMessage = async (res) => {
        try {
            const data = await res.clone().json();
            return data.message || data.error || data.msg || JSON.stringify(data);
        } catch {
            try {
                const text = await res.text();
                if (text) return text;
            } catch { /* ignore */ }
            return `HTTP ${res.status} ${res.statusText || ""}`.trim();
        }
    };

    const submitPengiriman = async () => {
        if (!modalTx) return;
        setSaving(true);
        setSaveError(null);
        try {
            const res = await fetch(`/api/transactions/${modalTx._id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status_pengiriman: form.status, // sudah lowercase: diproses/dikirim/diterima/batal
                    kurir: form.kurir,
                    no_resi: form.no_resi,
                    catatan_pengiriman: form.catatan,
                }),
            });
            if (!res.ok) throw new Error(await extractErrorMessage(res));

            // update optimis di state lokal supaya tabel langsung berubah
            setTransactions((prev) => prev.map((tx) =>
                tx._id === modalTx._id
                    ? { ...tx, status_pengiriman: form.status, kurir: form.kurir, no_resi: form.no_resi, catatan_pengiriman: form.catatan }
                    : tx
            ));
            setToast(`Pengiriman untuk ${modalTx.no_transaksi} berhasil ${modalTx.kurir || modalTx.no_resi ? "diperbarui" : "dibuat"}.`);
            setModalTx(null);
        } catch (e) {
            setSaveError(e.message || "Terjadi kesalahan saat menyimpan.");
        } finally {
            setSaving(false);
        }
    };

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
                        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#111827" }}>Pesanan</h1>
                        <p style={{ margin: 0, fontSize: 13, color: "#6b7280" }}>Kelola & buat pengiriman untuk pesanan yang masuk</p>
                    </div>
                </div>
                <button onClick={fetchData} style={{
                    background: "#f3f4f6", color: "#374151", border: "none",
                    borderRadius: 8, padding: "8px 18px", fontSize: 13,
                    fontWeight: 600, cursor: "pointer"
                }}>🔄 Muat Ulang</button>
            </div>

            <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 16px" }}>

                {/* Search */}
                <div style={{
                    background: "#fff", borderRadius: 12, padding: "12px 20px", marginBottom: 16,
                    display: "flex", alignItems: "center", gap: 10,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.07)"
                }}>
                    <span style={{ fontSize: 16 }}>🔍</span>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari pesanan: nama pelanggan, no. transaksi, produk, kurir, no. resi..."
                        style={{
                            flex: 1, border: "1.5px solid #d1d5db", borderRadius: 8,
                            padding: "8px 12px", fontSize: 13, color: "#111827", outline: "none"
                        }}
                    />
                    {searchQuery && (
                        <button onClick={() => setSearchQuery("")} style={{
                            border: "none", background: "#f3f4f6", color: "#6b7280",
                            borderRadius: 8, padding: "7px 12px", fontSize: 13, cursor: "pointer", fontWeight: 600
                        }}>✕ Hapus</button>
                    )}
                </div>

                {/* Filter status */}
                <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
                    {[
                        ["semua", "Semua"], ["diproses", "Diproses"], ["dikirim", "Dikirim"],
                        ["diterima", "Diterima"], ["batal", "Dibatalkan"],
                    ].map(([key, label]) => (
                        <button key={key} onClick={() => setStatusFilter(key)} style={{
                            padding: "7px 16px", borderRadius: 20, border: "1.5px solid",
                            borderColor: statusFilter === key ? "#10b981" : "#e5e7eb",
                            background: statusFilter === key ? "#ecfdf5" : "#fff",
                            color: statusFilter === key ? "#059669" : "#6b7280",
                            fontSize: 13, fontWeight: 600, cursor: "pointer",
                        }}>{label} <span style={{ opacity: 0.6 }}>({counts[key] ?? 0})</span></button>
                    ))}
                </div>

                {loading ? (
                    <div style={{ textAlign: "center", padding: 60, color: "#6b7280" }}>
                        <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
                        <p>Memuat pesanan...</p>
                    </div>
                ) : error ? (
                    <div style={{ textAlign: "center", padding: 60, color: "#ef4444" }}>
                        <div style={{ fontSize: 32, marginBottom: 12 }}>⚠️</div>
                        <p>{error}</p>
                        <button onClick={fetchData} style={{ marginTop: 12, padding: "8px 20px", background: "#10b981", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>Coba Lagi</button>
                    </div>
                ) : (
                    <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.07)", overflow: "hidden" }}>
                        <div style={{ padding: "18px 24px", borderBottom: "1px solid #f3f4f6" }}>
                            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#111827" }}>Daftar Pesanan</h2>
                            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b7280" }}>{filteredOrders.length} pesanan</p>
                        </div>
                        {filteredOrders.length === 0 ? (
                            <div style={{ textAlign: "center", padding: 48, color: "#9ca3af" }}>
                                <div style={{ fontSize: 36, marginBottom: 8 }}>📭</div>
                                <p style={{ margin: 0, fontWeight: 500 }}>{q ? "Tidak ditemukan hasil untuk pencarian ini" : "Belum ada pesanan"}</p>
                            </div>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                    <thead>
                                        <tr>
                                            <th style={thStyle(false)}>Tanggal</th>
                                            <th style={thStyle(false)}>No. Transaksi</th>
                                            <th style={thStyle(false)}>Pelanggan</th>
                                            <th style={thStyle(false)}>Produk</th>
                                            <th style={thStyle(false)}>Total</th>
                                            <th style={thStyle(false)}>Kurir / Resi</th>
                                            <th style={thStyle(true)}>Status</th>
                                            <th style={thStyle(true)}>Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredOrders.map((o) => (
                                            <tr key={o._id} style={{ borderBottom: "1px solid #f9fafb" }}
                                                onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                                                onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                                                <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                                                    <div style={{ fontWeight: 700, color: "#111827", fontSize: 13 }}>{fmtDate(o.tanggal)}</div>
                                                    <div style={{ color: "#9ca3af", fontSize: 11, marginTop: 2 }}>{fmtTime(o.tanggal)}</div>
                                                </td>
                                                <td style={{ padding: "12px 14px", fontSize: 12, color: "#6b7280", whiteSpace: "nowrap" }}>{o.no_transaksi}</td>
                                                <td style={{ padding: "12px 14px", fontSize: 13, fontWeight: 500, color: "#111827" }}>
                                                    {o.pelanggan}
                                                    {o.telepon && <div style={{ fontSize: 11, color: "#9ca3af" }}>{o.telepon}</div>}
                                                </td>
                                                <td style={{ padding: "12px 14px", fontSize: 12, color: "#374151", maxWidth: 220 }}>
                                                    {o.items.map((it, idx) => (
                                                        <div key={idx}>{it.nama} <span style={{ color: "#9ca3af" }}>×{it.qty}</span></div>
                                                    ))}
                                                </td>
                                                <td style={{ padding: "12px 14px", fontSize: 13, fontWeight: 700, color: "#111827" }}>{fmt(o.total)}</td>
                                                <td style={{ padding: "12px 14px", fontSize: 12, color: "#374151" }}>
                                                    {o.kurir || o.no_resi ? (
                                                        <>
                                                            <div style={{ fontWeight: 600 }}>{o.kurir || "—"}</div>
                                                            <div style={{ color: "#9ca3af" }}>{o.no_resi || "—"}</div>
                                                        </>
                                                    ) : <span style={{ color: "#d1d5db" }}>Belum dibuat</span>}
                                                </td>
                                                <td style={{ padding: "12px 14px", textAlign: "center" }}>
                                                    <StatusBadge status={o.status} />
                                                </td>
                                                <td style={{ padding: "12px 14px", textAlign: "center" }}>
                                                    <button onClick={() => openModal(o)} style={{
                                                        background: o.kurir || o.no_resi ? "#eff6ff" : "#10b981",
                                                        color: o.kurir || o.no_resi ? "#1d4ed8" : "#fff",
                                                        border: "none", borderRadius: 8, padding: "6px 14px",
                                                        fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap"
                                                    }}>
                                                        {o.kurir || o.no_resi ? "✏️ Update" : "🚚 Buat Pengiriman"}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Modal Buat/Update Pengiriman */}
            {modalTx && (
                <div onClick={closeModal} style={{
                    position: "fixed", inset: 0, background: "rgba(17,24,39,0.5)",
                    display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16
                }}>
                    <div onClick={(e) => e.stopPropagation()} style={{
                        background: "#fff", borderRadius: 14, padding: 24, width: "100%", maxWidth: 440,
                        boxShadow: "0 10px 40px rgba(0,0,0,0.2)"
                    }}>
                        <h3 style={{ margin: "0 0 4px", fontSize: 17, fontWeight: 800, color: "#111827" }}>
                            {modalTx.kurir || modalTx.no_resi ? "Update Pengiriman" : "Buat Pengiriman"}
                        </h3>
                        <p style={{ margin: "0 0 18px", fontSize: 13, color: "#6b7280" }}>
                            {modalTx.no_transaksi} · {modalTx.pelanggan}
                        </p>

                        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                            <label style={{ fontSize: 13 }}>
                                <div style={{ fontWeight: 600, color: "#374151", marginBottom: 6 }}>Status Pengiriman</div>
                                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                                    style={{ width: "100%", border: "1.5px solid #d1d5db", borderRadius: 8, padding: "8px 10px", fontSize: 13, color: "#111827", outline: "none" }}>
                                    <option value="diproses">Diproses</option>
                                    <option value="dikirim">Dikirim</option>
                                    <option value="diterima">Diterima</option>
                                    <option value="batal">Dibatalkan</option>
                                </select>
                            </label>

                            <label style={{ fontSize: 13 }}>
                                <div style={{ fontWeight: 600, color: "#374151", marginBottom: 6 }}>Kurir</div>
                                <input type="text" value={form.kurir} onChange={(e) => setForm({ ...form, kurir: e.target.value })}
                                    placeholder="Contoh: JNE, J&T, Gojek Instant..."
                                    style={{ width: "100%", border: "1.5px solid #d1d5db", borderRadius: 8, padding: "8px 10px", fontSize: 13, color: "#111827", outline: "none", boxSizing: "border-box" }} />
                            </label>

                            <label style={{ fontSize: 13 }}>
                                <div style={{ fontWeight: 600, color: "#374151", marginBottom: 6 }}>No. Resi</div>
                                <input type="text" value={form.no_resi} onChange={(e) => setForm({ ...form, no_resi: e.target.value })}
                                    placeholder="Nomor resi pengiriman"
                                    style={{ width: "100%", border: "1.5px solid #d1d5db", borderRadius: 8, padding: "8px 10px", fontSize: 13, color: "#111827", outline: "none", boxSizing: "border-box" }} />
                            </label>

                            <label style={{ fontSize: 13 }}>
                                <div style={{ fontWeight: 600, color: "#374151", marginBottom: 6 }}>Catatan (opsional)</div>
                                <textarea value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                                    rows={2} placeholder="Catatan tambahan untuk pesanan ini"
                                    style={{ width: "100%", border: "1.5px solid #d1d5db", borderRadius: 8, padding: "8px 10px", fontSize: 13, color: "#111827", outline: "none", resize: "vertical", boxSizing: "border-box", fontFamily: "inherit" }} />
                            </label>
                        </div>

                        {saveError && (
                            <p style={{ marginTop: 12, fontSize: 12, color: "#dc2626", background: "#fef2f2", padding: "8px 10px", borderRadius: 8 }}>{saveError}</p>
                        )}

                        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                            <button onClick={closeModal} disabled={saving} style={{
                                flex: 1, background: "#f3f4f6", color: "#374151", border: "none",
                                borderRadius: 8, padding: "10px 0", fontSize: 13, fontWeight: 700, cursor: "pointer"
                            }}>Batal</button>
                            <button onClick={submitPengiriman} disabled={saving} style={{
                                flex: 1, background: "#10b981", color: "#fff", border: "none",
                                borderRadius: 8, padding: "10px 0", fontSize: 13, fontWeight: 700,
                                cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1
                            }}>{saving ? "Menyimpan..." : "Simpan"}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast sukses */}
            {toast && (
                <div style={{
                    position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
                    background: "#111827", color: "#fff", padding: "10px 20px", borderRadius: 10,
                    fontSize: 13, fontWeight: 600, boxShadow: "0 6px 20px rgba(0,0,0,0.25)", zIndex: 60
                }}>
                    ✅ {toast}
                </div>
            )}
        </div>
    );
}