"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const s = {
    page: {
        minHeight: "100vh",
        background: "#f1f5f9",
        fontFamily: "'Segoe UI', sans-serif",
        padding: "32px",
    },
    topBar: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: "24px",
    },
    pageTitle: {
        fontSize: "26px",
        fontWeight: "700",
        color: "#0f172a",
        margin: 0,
    },
    pageSubtitle: {
        fontSize: "14px",
        color: "#64748b",
        margin: "4px 0 0",
    },
    btnGroup: {
        display: "flex",
        gap: "10px",
    },
    btnTambah: {
        background: "linear-gradient(135deg, #1d4ed8, #2563eb)",
        color: "#fff",
        padding: "11px 22px",
        border: "none",
        borderRadius: "10px",
        cursor: "pointer",
        fontWeight: "600",
        fontSize: "14px",
        boxShadow: "0 4px 12px rgba(37,99,235,0.35)",
    },
    btnLaporan: {
        background: "linear-gradient(135deg, #059669, #10b981)",
        color: "#fff",
        padding: "11px 22px",
        border: "none",
        borderRadius: "10px",
        cursor: "pointer",
        fontWeight: "600",
        fontSize: "14px",
        boxShadow: "0 4px 12px rgba(16,185,129,0.35)",
    },
    tableCard: {
        background: "#fff",
        borderRadius: "14px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.07)",
        overflow: "hidden",
    },
    tableHeader: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "16px 20px",
        borderBottom: "1px solid #f1f5f9",
    },
    searchWrap: {
        display: "flex",
        alignItems: "center",
        gap: "10px",
        background: "#f8fafc",
        border: "1.5px solid #e2e8f0",
        borderRadius: "8px",
        padding: "0 14px",
        width: "320px",
    },
    search: {
        border: "none",
        background: "transparent",
        padding: "10px 0",
        fontSize: "14px",
        color: "#0f172a",
        outline: "none",
        width: "100%",
    },
    resultCount: {
        fontSize: "13px",
        color: "#94a3b8",
    },
    tableWrap: {
        overflowX: "auto",
    },
    table: {
        width: "100%",
        borderCollapse: "collapse",
    },
    th: {
        background: "#f8fafc",
        padding: "12px 14px",
        textAlign: "center",
        fontSize: "12px",
        fontWeight: "600",
        color: "#64748b",
        textTransform: "uppercase",
        letterSpacing: "0.5px",
        borderBottom: "1px solid #e2e8f0",
        whiteSpace: "nowrap",
    },
    tr: {
        borderBottom: "1px solid #f1f5f9",
        background: "#fff",
    },
    td: {
        padding: "12px 14px",
        fontSize: "14px",
        color: "#334155",
        verticalAlign: "middle",
    },
    tdCenter: {
        padding: "12px 14px",
        fontSize: "14px",
        color: "#334155",
        verticalAlign: "middle",
        textAlign: "center",
    },
    rowNum: {
        background: "#f1f5f9",
        color: "#64748b",
        borderRadius: "6px",
        padding: "3px 9px",
        fontSize: "12px",
        fontWeight: "600",
    },
    productImg: {
        borderRadius: "8px",
        objectFit: "cover",
        border: "2px solid #e2e8f0",
    },
    kode: {
        background: "#eff6ff",
        color: "#1d4ed8",
        borderRadius: "6px",
        padding: "3px 10px",
        fontSize: "12px",
        fontWeight: "600",
    },
    namaText: {
        fontWeight: "600",
        color: "#0f172a",
    },
    deskripsiText: {
        fontSize: "13px",
        color: "#94a3b8",
        maxWidth: "180px",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
    },
    beratBadge: {
        background: "#f0fdf4",
        color: "#16a34a",
        borderRadius: "6px",
        padding: "3px 10px",
        fontSize: "12px",
        fontWeight: "600",
    },
    hargaPokok: {
        fontSize: "13px",
        color: "#94a3b8",
    },
    hargaJual: {
        fontSize: "13px",
        fontWeight: "600",
        color: "#0f172a",
    },
    stokBadge: {
        borderRadius: "20px",
        padding: "4px 12px",
        fontSize: "12px",
        fontWeight: "600",
    },
    actionGroup: {
        display: "flex",
        flexDirection: "column",
        gap: "5px",
        alignItems: "center",
    },
    btnEdit: {
        background: "#fbbf24",
        border: "none",
        padding: "6px 12px",
        borderRadius: "6px",
        cursor: "pointer",
        fontSize: "12px",
        fontWeight: "600",
        width: "80px",
    },
    btnHapus: {
        background: "#ef4444",
        color: "#fff",
        border: "none",
        padding: "6px 12px",
        borderRadius: "6px",
        cursor: "pointer",
        fontSize: "12px",
        fontWeight: "600",
        width: "80px",
    },
    loadingBox: {
        padding: "60px",
        textAlign: "center",
        color: "#94a3b8",
        fontSize: "15px",
    },
    emptyBox: {
        padding: "60px",
        textAlign: "center",
        color: "#94a3b8",
        fontSize: "15px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "10px",
    },
    paginationWrap: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "14px 20px",
        borderTop: "1px solid #f1f5f9",
        flexWrap: "wrap",
        gap: "10px",
    },
    paginationInfo: {
        fontSize: "13px",
        color: "#64748b",
    },
    paginationControls: {
        display: "flex",
        alignItems: "center",
        gap: "4px",
    },
    pageBtn: {
        minWidth: "34px",
        height: "34px",
        padding: "0 10px",
        border: "1.5px solid #e2e8f0",
        borderRadius: "8px",
        background: "#fff",
        color: "#334155",
        fontSize: "13px",
        fontWeight: "600",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
    pageBtnActive: {
        minWidth: "34px",
        height: "34px",
        padding: "0 10px",
        border: "1.5px solid #2563eb",
        borderRadius: "8px",
        background: "linear-gradient(135deg, #1d4ed8, #2563eb)",
        color: "#fff",
        fontSize: "13px",
        fontWeight: "700",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
    pageBtnDisabled: {
        minWidth: "34px",
        height: "34px",
        padding: "0 10px",
        border: "1.5px solid #e2e8f0",
        borderRadius: "8px",
        background: "#f8fafc",
        color: "#cbd5e1",
        fontSize: "13px",
        fontWeight: "600",
        cursor: "not-allowed",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
    perPageWrap: {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        fontSize: "13px",
        color: "#64748b",
    },
    perPageSelect: {
        border: "1.5px solid #e2e8f0",
        borderRadius: "8px",
        padding: "5px 10px",
        fontSize: "13px",
        color: "#334155",
        background: "#f8fafc",
        cursor: "pointer",
        outline: "none",
    },
};

const DOTS = "...";

function getPageNumbers(currentPage, totalPages) {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 4) return [1, 2, 3, 4, 5, DOTS, totalPages];
    if (currentPage >= totalPages - 3) return [1, DOTS, totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    return [1, DOTS, currentPage - 1, currentPage, currentPage + 1, DOTS, totalPages];
}

export default function Home() {
    const [data, setData] = useState([]);
    const [keyword, setKeyword] = useState("");
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const router = useRouter();

    useEffect(() => { loadData(); }, []);
    useEffect(() => { setCurrentPage(1); }, [keyword, perPage]);

    async function loadData() {
        setLoading(true);
        try {
            const res = await fetch("/api/products");
            const result = await res.json();
            setData(Array.isArray(result) ? result : []);
        } catch (err) {
            console.error(err);
            setData([]);
        }
        setLoading(false);
    }

    async function handleDelete(id) {
        if (!confirm("Yakin ingin menghapus produk ini?")) return;
        await fetch(`/api/products/${id}`, { method: "DELETE" });
        loadData();
    }

    const filtered = data.filter(item =>
        item.nama?.toLowerCase().includes(keyword.toLowerCase()) ||
        item.deskripsi?.toLowerCase().includes(keyword.toLowerCase()) ||
        String(item.id_produk)?.includes(keyword)
    );

    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = (safePage - 1) * perPage;
    const paginated = filtered.slice(startIndex, startIndex + perPage);
    const pageNumbers = getPageNumbers(safePage, totalPages);
    const startRow = filtered.length === 0 ? 0 : startIndex + 1;
    const endRow = Math.min(startIndex + perPage, filtered.length);

    return (
        <div style={s.page}>
            <div style={s.topBar}>
                <div>
                    <h1 style={s.pageTitle}>Data Produk Emas</h1>
                    <p style={s.pageSubtitle}>Kelola seluruh produk emas toko Anda</p>
                </div>
                <div style={s.btnGroup}>
                    <button style={s.btnLaporan} onClick={() => router.push("/laporan")}>
                        📊 Laporan
                    </button>
                    <button style={s.btnTambah} onClick={() => router.push("/add")}>
                        + Tambah Produk
                    </button>
                </div>
            </div>

            <div style={s.tableCard}>
                <div style={s.tableHeader}>
                    <div style={s.searchWrap}>
                        <span>🔍</span>
                        <input
                            style={s.search}
                            placeholder="Cari kode, nama, atau deskripsi..."
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                    </div>
                    <div style={s.resultCount}>{filtered.length} produk ditemukan</div>
                </div>

                <div style={s.tableWrap}>
                    {loading ? (
                        <div style={s.loadingBox}>⏳ Memuat data...</div>
                    ) : filtered.length === 0 ? (
                        <div style={s.emptyBox}>
                            <div style={{ fontSize: "40px" }}>🔍</div>
                            <div>Tidak ada produk ditemukan</div>
                        </div>
                    ) : (
                        <table style={s.table}>
                            <thead>
                                <tr>
                                    {["No", "Gambar", "Kode", "Nama", "Deskripsi", "Berat (g)", "Harga Pokok", "Harga Jual", "Stok", "Aksi"].map(col => (
                                        <th key={col} style={s.th}>{col}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {paginated.map((item, i) => (
                                    <tr key={item._id} style={s.tr}
                                        onMouseEnter={e => e.currentTarget.style.background = "#f8faff"}
                                        onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                                    >
                                        <td style={s.tdCenter}><span style={s.rowNum}>{startIndex + i + 1}</span></td>
                                        <td style={s.tdCenter}>
                                            <img
                                                src={
                                                    item.gambar
                                                        ? item.gambar.startsWith("/") ? item.gambar : `/uploads/${item.gambar}`
                                                        : "/no-image.png"
                                                }
                                                width="48" height="48"
                                                style={s.productImg}
                                                onError={e => { e.target.onerror = null; e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48'%3E%3Crect width='48' height='48' fill='%23e2e8f0'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dominant-baseline='middle' fill='%2394a3b8' font-size='10'%3ENo Img%3C/text%3E%3C/svg%3E"; }}
                                                alt={item.nama}
                                            />
                                        </td>
                                        <td style={s.tdCenter}><span style={s.kode}>{item.id_produk}</span></td>
                                        <td style={s.td}><div style={s.namaText}>{item.nama}</div></td>
                                        <td style={s.td}><div style={s.deskripsiText}>{item.deskripsi}</div></td>
                                        <td style={s.tdCenter}><span style={s.beratBadge}>{item.berat}g</span></td>
                                        <td style={s.tdCenter}><div style={s.hargaPokok}>Rp {Number(item.harga_pokok || 0).toLocaleString("id-ID")}</div></td>
                                        <td style={s.tdCenter}><div style={s.hargaJual}>Rp {Number(item.harga || 0).toLocaleString("id-ID")}</div></td>
                                        <td style={s.tdCenter}>
                                            <span style={{
                                                ...s.stokBadge,
                                                background: item.stok > 5 ? "#dcfce7" : item.stok > 0 ? "#fef9c3" : "#fee2e2",
                                                color: item.stok > 5 ? "#16a34a" : item.stok > 0 ? "#b45309" : "#dc2626",
                                            }}>
                                                {item.stok}
                                            </span>
                                        </td>
                                        <td style={s.tdCenter}>
                                            <div style={s.actionGroup}>
                                                <button style={s.btnEdit} onClick={() => router.push(`/edit/${item._id}`)}>✏️ Edit</button>
                                                <button style={s.btnHapus} onClick={() => handleDelete(item._id)}>🗑️ Hapus</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {!loading && filtered.length > 0 && (
                    <div style={s.paginationWrap}>
                        <div style={s.paginationInfo}>
                            Menampilkan <strong>{startRow}–{endRow}</strong> dari <strong>{filtered.length}</strong> produk
                        </div>
                        <div style={s.paginationControls}>
                            <button
                                style={safePage === 1 ? s.pageBtnDisabled : s.pageBtn}
                                onClick={() => safePage > 1 && setCurrentPage(safePage - 1)}
                                disabled={safePage === 1}
                            >‹</button>
                            {pageNumbers.map((page, idx) =>
                                page === DOTS ? (
                                    <span key={`dots-${idx}`} style={{ padding: "0 4px", color: "#94a3b8", fontSize: "14px" }}>···</span>
                                ) : (
                                    <button
                                        key={page}
                                        style={page === safePage ? s.pageBtnActive : s.pageBtn}
                                        onClick={() => setCurrentPage(page)}
                                    >{page}</button>
                                )
                            )}
                            <button
                                style={safePage === totalPages ? s.pageBtnDisabled : s.pageBtn}
                                onClick={() => safePage < totalPages && setCurrentPage(safePage + 1)}
                                disabled={safePage === totalPages}
                            >›</button>
                        </div>
                        <div style={s.perPageWrap}>
                            <span>Baris per halaman:</span>
                            <select style={s.perPageSelect} value={perPage} onChange={e => setPerPage(Number(e.target.value))}>
                                {[5, 10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}