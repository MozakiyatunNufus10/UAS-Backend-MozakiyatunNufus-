"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

export default function Edit() {
    const router = useRouter();
    const params = useParams();
    const id = params.id;
    const fileRef = useRef(null);

    const [data, setData] = useState({
        id_produk: "",
        nama: "",
        deskripsi: "",
        berat: "",
        stok: "",
        harga: "",
        harga_pokok: "",
        gambar: "",
    });

    const [fileName, setFileName] = useState("Belum ada gambar baru");
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                const res = await fetch(`/api/products/${id}`);
                const item = await res.json();
                setData({
                    id_produk: String(item.id_produk || ""),   // ✅ selalu string
                    nama: String(item.nama || ""),              // ✅ selalu string
                    deskripsi: String(item.deskripsi || ""),
                    berat: String(item.berat || ""),
                    stok: String(item.stok || ""),
                    harga: item.harga ? new Intl.NumberFormat("id-ID").format(item.harga) : "",
                    harga_pokok: item.harga_pokok ? new Intl.NumberFormat("id-ID").format(item.harga_pokok) : "",
                    gambar: item.gambar || "",
                });
            } catch (err) {
                console.error(err);
                alert("Gagal memuat data produk");
            }
            setFetching(false);
        }
        if (id) fetchData();
    }, [id]);

    function formatRupiah(value) {
        if (!value) return "";
        return new Intl.NumberFormat("id-ID").format(value);
    }

    function set(field, value) {
        setData(prev => ({ ...prev, [field]: value }));
    }

    async function handleSubmit(e) {
        e.preventDefault();

        // ✅ String() agar .trim() tidak error walau nilainya number
        if (!String(data.id_produk).trim() || !String(data.nama).trim()) {
            alert("Kode Produk dan Nama wajib diisi!");
            return;
        }

        setLoading(true);

        try {
            if (fileRef.current?.files[0]) {
                const formData = new FormData();
                formData.append("id_produk", String(data.id_produk));
                formData.append("nama", String(data.nama));
                formData.append("deskripsi", String(data.deskripsi));
                formData.append("berat", data.berat || "0");
                formData.append("stok", data.stok || "0");
                formData.append("harga", String(Number(String(data.harga || "0").replace(/\./g, ""))));
                formData.append("harga_pokok", String(Number(String(data.harga_pokok || "0").replace(/\./g, ""))));
                formData.append("gambar", fileRef.current.files[0]);

                const res = await fetch(`/api/products/${id}`, {
                    method: "PUT",
                    body: formData,
                });
                const result = await res.json();
                if (result.error) throw new Error(result.error);
            } else {
                const body = {
                    id_produk: String(data.id_produk),
                    nama: String(data.nama),
                    deskripsi: String(data.deskripsi),
                    berat: Number(data.berat || 0),
                    stok: Number(data.stok || 0),
                    harga: Number(String(data.harga || "0").replace(/\./g, "")),
                    harga_pokok: Number(String(data.harga_pokok || "0").replace(/\./g, "")),
                };

                const res = await fetch(`/api/products/${id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(body),
                });
                const result = await res.json();
                if (result.error) throw new Error(result.error);
            }

            alert("✅ Produk berhasil diupdate!");
            router.push("/");
        } catch (err) {
            console.error(err);
            alert("❌ Gagal update: " + err.message);
        }

        setLoading(false);
    }

    const s = {
        page: {
            minHeight: "100vh",
            background: "#f1f5f9",
            display: "flex",
            justifyContent: "center",
            padding: "40px 20px",
            fontFamily: "'Segoe UI', sans-serif",
        },
        card: {
            background: "#fff",
            padding: "32px",
            borderRadius: "14px",
            width: "100%",
            maxWidth: "500px",
            boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
            height: "fit-content",
        },
        title: { fontSize: "22px", fontWeight: "700", color: "#0f172a", margin: "0 0 24px 0" },
        label: { display: "block", fontSize: "13px", fontWeight: "600", color: "#374151", marginBottom: "5px" },
        inputWrap: { marginBottom: "16px" },
        input: {
            width: "100%", padding: "10px 12px", border: "1.5px solid #e2e8f0",
            borderRadius: "8px", fontSize: "14px", color: "#0f172a",
            outline: "none", boxSizing: "border-box", background: "#fafafa",
        },
        textarea: {
            width: "100%", padding: "10px 12px", border: "1.5px solid #e2e8f0",
            borderRadius: "8px", fontSize: "14px", color: "#0f172a",
            outline: "none", boxSizing: "border-box", background: "#fafafa",
            minHeight: "80px", resize: "vertical",
        },
        fileWrap: { display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" },
        btnFile: {
            background: "#f1f5f9", border: "1.5px solid #e2e8f0", padding: "9px 16px",
            borderRadius: "8px", cursor: "pointer", fontSize: "13px", fontWeight: "600",
            color: "#374151", whiteSpace: "nowrap",
        },
        currentImg: { fontSize: "12px", color: "#94a3b8", marginBottom: "8px" },
        btnGroup: { display: "flex", gap: "10px", marginTop: "8px" },
        btnSubmit: {
            flex: 1, background: "linear-gradient(135deg, #1d4ed8, #2563eb)",
            color: "#fff", border: "none", padding: "12px", borderRadius: "8px",
            cursor: "pointer", fontSize: "15px", fontWeight: "600",
        },
        btnBack: {
            background: "#f1f5f9", color: "#374151", border: "1.5px solid #e2e8f0",
            padding: "12px 20px", borderRadius: "8px", cursor: "pointer", fontSize: "14px", fontWeight: "600",
        },
        loadingStyle: { padding: "60px", textAlign: "center", color: "#94a3b8" },
    };

    if (fetching) return (
        <div style={s.page}>
            <div style={s.card}>
                <div style={s.loadingStyle}>⏳ Memuat data...</div>
            </div>
        </div>
    );

    return (
        <div style={s.page}>
            <div style={s.card}>
                <h2 style={s.title}>✏️ Edit Produk</h2>

                <form onSubmit={handleSubmit}>
                    <div style={s.inputWrap}>
                        <label style={s.label}>Kode Produk *</label>
                        <input
                            style={{ ...s.input, background: "#e2e8f0", color: "#64748b", cursor: "not-allowed" }}
                            value={data.id_produk}
                            readOnly
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Nama Produk *</label>
                        <input
                            style={s.input}
                            value={data.nama}
                            onChange={e => set("nama", e.target.value)}
                            required
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Deskripsi</label>
                        <textarea
                            style={s.textarea}
                            value={data.deskripsi}
                            onChange={e => set("deskripsi", e.target.value)}
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Berat (gram)</label>
                        <input
                            style={s.input}
                            type="number"
                            min="0"
                            step="0.01"
                            value={data.berat}
                            onChange={e => set("berat", e.target.value)}
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Stok</label>
                        <input
                            style={s.input}
                            type="number"
                            min="0"
                            value={data.stok}
                            onChange={e => set("stok", e.target.value)}
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Harga Pokok (Rp)</label>
                        <input
                            style={s.input}
                            value={data.harga_pokok}
                            onChange={e => {
                                const raw = e.target.value.replace(/\D/g, "");
                                set("harga_pokok", formatRupiah(raw));
                            }}
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Harga Jual (Rp)</label>
                        <input
                            style={s.input}
                            value={data.harga}
                            onChange={e => {
                                const raw = e.target.value.replace(/\D/g, "");
                                set("harga", formatRupiah(raw));
                            }}
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Gambar Produk</label>
                        {data.gambar && (
                            <div style={s.currentImg}>Gambar saat ini: {data.gambar}</div>
                        )}
                        <div style={s.fileWrap}>
                            <button
                                type="button"
                                style={s.btnFile}
                                onClick={() => fileRef.current.click()}
                            >
                                📁 Ganti Gambar
                            </button>
                            <span style={{ fontSize: "13px", color: "#64748b" }}>{fileName}</span>
                        </div>
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            style={{ display: "none" }}
                            onChange={e => {
                                const file = e.target.files[0];
                                setFileName(file ? file.name : "Belum ada gambar baru");
                            }}
                        />
                    </div>

                    <div style={s.btnGroup}>
                        <button type="button" style={s.btnBack} onClick={() => router.push("/")}>
                            ← Kembali
                        </button>
                        <button type="submit" style={s.btnSubmit} disabled={loading}>
                            {loading ? "⏳ Menyimpan..." : "💾 Update Produk"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}