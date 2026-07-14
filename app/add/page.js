"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

export default function Add() {
    const router = useRouter();
    const galleryRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);

    const [data, setData] = useState({
        id_produk: "",
        nama: "",
        deskripsi: "",
        berat: "",
        stok: "",
        harga: "",
        harga_pokok: "",
    });

    const [selectedFile, setSelectedFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [fileName, setFileName] = useState("Belum ada gambar dipilih");
    const [loading, setLoading] = useState(false);

    const [cameraOpen, setCameraOpen] = useState(false);
    const [cameraError, setCameraError] = useState("");
    const [cameraReady, setCameraReady] = useState(false);

    // Callback ref: dipanggil tepat saat elemen <video> benar-benar ada di DOM.
    // Ini mencegah race condition "srcObject diset sebelum video siap".
    const [videoEl, setVideoEl] = useState(null);
    const videoCallbackRef = useCallback(node => {
        setVideoEl(node);
    }, []);

    function formatRupiah(value) {
        if (!value) return "";
        return new Intl.NumberFormat("id-ID").format(value);
    }

    function set(field, value) {
        setData(prev => ({ ...prev, [field]: value }));
    }

    function handleFilePicked(file) {
        if (!file) {
            setSelectedFile(null);
            setFileName("Belum ada gambar dipilih");
            setPreview(null);
            return;
        }
        setSelectedFile(file);
        setFileName(file.name || "Foto kamera");
        setPreview(URL.createObjectURL(file));
    }

    function removeImage() {
        setSelectedFile(null);
        setFileName("Belum ada gambar dipilih");
        setPreview(null);
        if (galleryRef.current) galleryRef.current.value = "";
    }

    // ── Kamera (webcam laptop / kamera HP via browser) ──────────────────

    function stopStream() {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
    }

    function openCamera() {
        setCameraError("");
        setCameraReady(false);
        setCameraOpen(true); // buka modal dulu, supaya elemen <video> ke-mount
    }

    function closeCamera() {
        stopStream();
        setCameraOpen(false);
        setCameraReady(false);
        setCameraError("");
    }

    // Begitu modal terbuka DAN elemen video sudah ter-mount (videoEl tersedia),
    // baru kita minta akses kamera & pasang stream-nya. Ini menghindari
    // kondisi srcObject diset ke video yang belum ada di DOM.
    useEffect(() => {
        if (!cameraOpen || !videoEl) return;

        let cancelled = false;

        async function startCamera() {
            try {
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    setCameraError("Browser ini tidak mendukung akses kamera. Coba pakai Chrome/Edge terbaru.");
                    return;
                }

                // Coba kamera belakang dulu (HP), kalau tidak ada fallback ke kamera apa saja (laptop).
                let stream;
                try {
                    stream = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: { ideal: "environment" } },
                        audio: false,
                    });
                } catch {
                    stream = await navigator.mediaDevices.getUserMedia({
                        video: true,
                        audio: false,
                    });
                }

                if (cancelled) {
                    stream.getTracks().forEach(t => t.stop());
                    return;
                }

                streamRef.current = stream;
                videoEl.srcObject = stream;

                videoEl.onloadedmetadata = () => {
                    if (cancelled) return;
                    videoEl.play()
                        .then(() => setCameraReady(true))
                        .catch(err => {
                            console.error("Gagal play video:", err);
                            setCameraError("Kamera terdeteksi tapi gagal menampilkan video. Coba tutup & buka lagi.");
                        });
                };
            } catch (err) {
                console.error(err);
                if (cancelled) return;
                if (err.name === "NotAllowedError") {
                    setCameraError("Akses kamera ditolak. Klik ikon 🔒/kamera di address bar, izinkan akses, lalu coba lagi.");
                } else if (err.name === "NotFoundError") {
                    setCameraError("Tidak ditemukan kamera di perangkat ini.");
                } else if (err.name === "NotReadableError") {
                    setCameraError("Kamera sedang dipakai aplikasi lain (mis. Zoom/Teams). Tutup aplikasi itu lalu coba lagi.");
                } else {
                    setCameraError("Tidak bisa membuka kamera: " + err.message);
                }
            }
        }

        startCamera();

        return () => {
            cancelled = true;
        };
    }, [cameraOpen, videoEl]);

    // Pastikan kamera dimatikan saat komponen unmount
    useEffect(() => {
        return () => stopStream();
    }, []);

    function takePhoto() {
        const video = videoEl;
        const canvas = canvasRef.current;
        if (!video || !canvas || !video.videoWidth) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(blob => {
            if (!blob) return;
            const file = new File([blob], `foto-produk-${Date.now()}.jpg`, { type: "image/jpeg" });
            handleFilePicked(file);
            closeCamera();
        }, "image/jpeg", 0.9);
    }

    async function handleSubmit(e) {
        e.preventDefault();

        if (!data.id_produk.trim() || !data.nama.trim()) {
            alert("Kode Produk dan Nama wajib diisi!");
            return;
        }

        setLoading(true);

        try {
            const formData = new FormData();
            formData.append("id_produk", data.id_produk);
            formData.append("nama", data.nama);
            formData.append("deskripsi", data.deskripsi);
            formData.append("berat", data.berat || "0");
            formData.append("stok", data.stok || "0");
            formData.append("harga", String(Number((data.harga || "0").replace(/\./g, ""))));
            formData.append("harga_pokok", String(Number((data.harga_pokok || "0").replace(/\./g, ""))));

            if (selectedFile) {
                formData.append("gambar", selectedFile);
            }

            const res = await fetch("/api/products", {
                method: "POST",
                body: formData,
            });

            const result = await res.json();

            if (result.success) {
                alert("✅ Berhasil tambah produk!");
                router.push("/");
            } else {
                alert("❌ Gagal: " + (result.error || "Terjadi kesalahan"));
            }
        } catch (err) {
            console.error(err);
            alert("❌ Error koneksi ke server");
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
        title: {
            fontSize: "22px",
            fontWeight: "700",
            color: "#0f172a",
            marginBottom: "24px",
            margin: "0 0 24px 0",
        },
        label: {
            display: "block",
            fontSize: "13px",
            fontWeight: "600",
            color: "#374151",
            marginBottom: "5px",
        },
        inputWrap: {
            marginBottom: "16px",
        },
        input: {
            width: "100%",
            padding: "10px 12px",
            border: "1.5px solid #e2e8f0",
            borderRadius: "8px",
            fontSize: "14px",
            color: "#0f172a",
            outline: "none",
            boxSizing: "border-box",
            background: "#fafafa",
        },
        textarea: {
            width: "100%",
            padding: "10px 12px",
            border: "1.5px solid #e2e8f0",
            borderRadius: "8px",
            fontSize: "14px",
            color: "#0f172a",
            outline: "none",
            boxSizing: "border-box",
            background: "#fafafa",
            minHeight: "80px",
            resize: "vertical",
        },
        fileWrap: {
            display: "flex",
            alignItems: "center",
            gap: "10px",
            marginBottom: "10px",
            flexWrap: "wrap",
        },
        btnFile: {
            background: "#f1f5f9",
            border: "1.5px solid #e2e8f0",
            padding: "9px 16px",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: "600",
            color: "#374151",
            whiteSpace: "nowrap",
        },
        btnCamera: {
            background: "#eff6ff",
            border: "1.5px solid #bfdbfe",
            padding: "9px 16px",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: "600",
            color: "#1d4ed8",
            whiteSpace: "nowrap",
        },
        fileNameText: {
            fontSize: "13px",
            color: "#64748b",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            flex: 1,
            minWidth: "120px",
        },
        previewWrap: {
            position: "relative",
            width: "100%",
            marginBottom: "16px",
        },
        previewImg: {
            width: "100%",
            maxHeight: "220px",
            objectFit: "cover",
            borderRadius: "10px",
            border: "1.5px solid #e2e8f0",
            display: "block",
        },
        btnRemove: {
            position: "absolute",
            top: "8px",
            right: "8px",
            background: "rgba(15,23,42,0.75)",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            padding: "5px 10px",
            fontSize: "12px",
            fontWeight: "600",
            cursor: "pointer",
        },
        btnGroup: {
            display: "flex",
            gap: "10px",
            marginTop: "8px",
        },
        btnSubmit: {
            flex: 1,
            background: "linear-gradient(135deg, #1d4ed8, #2563eb)",
            color: "#fff",
            border: "none",
            padding: "12px",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "15px",
            fontWeight: "600",
            boxShadow: "0 4px 12px rgba(37,99,235,0.3)",
        },
        btnBack: {
            background: "#f1f5f9",
            color: "#374151",
            border: "1.5px solid #e2e8f0",
            padding: "12px 20px",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "600",
        },
        modalOverlay: {
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "20px",
        },
        modalCard: {
            background: "#0f172a",
            borderRadius: "14px",
            padding: "16px",
            width: "100%",
            maxWidth: "480px",
            boxShadow: "0 10px 40px rgba(0,0,0,0.4)",
        },
        modalVideoWrap: {
            position: "relative",
            width: "100%",
            minHeight: "240px",
            borderRadius: "10px",
            background: "#000",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
        },
        modalVideo: {
            width: "100%",
            maxHeight: "60vh",
            display: "block",
        },
        modalBtnGroup: {
            display: "flex",
            gap: "10px",
            marginTop: "14px",
        },
        btnCapture: {
            flex: 1,
            background: "linear-gradient(135deg, #1d4ed8, #2563eb)",
            color: "#fff",
            border: "none",
            padding: "12px",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "15px",
            fontWeight: "700",
        },
        btnCaptureDisabled: {
            flex: 1,
            background: "#475569",
            color: "#cbd5e1",
            border: "none",
            padding: "12px",
            borderRadius: "8px",
            cursor: "not-allowed",
            fontSize: "15px",
            fontWeight: "700",
        },
        btnCloseModal: {
            background: "rgba(255,255,255,0.1)",
            color: "#e2e8f0",
            border: "1.5px solid rgba(255,255,255,0.2)",
            padding: "12px 18px",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "14px",
            fontWeight: "600",
        },
        cameraStatusOverlay: {
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#cbd5e1",
            fontSize: "13px",
            textAlign: "center",
            padding: "20px",
        },
        cameraErrorOverlay: {
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fca5a5",
            fontSize: "13px",
            textAlign: "center",
            padding: "20px",
            background: "#1e1b1b",
        },
    };

    return (
        <div style={s.page}>
            <div style={s.card}>
                <h2 style={s.title}>➕ Tambah Produk</h2>

                <form onSubmit={handleSubmit}>
                    <div style={s.inputWrap}>
                        <label style={s.label}>Kode Produk *</label>
                        <input
                            style={s.input}
                            placeholder="Contoh: PRD-001"
                            value={data.id_produk}
                            onChange={e => set("id_produk", e.target.value)}
                            required
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Nama Produk *</label>
                        <input
                            style={s.input}
                            placeholder="Contoh: Cincin Emas 22K"
                            value={data.nama}
                            onChange={e => set("nama", e.target.value)}
                            required
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Deskripsi</label>
                        <textarea
                            style={s.textarea}
                            placeholder="Deskripsi produk..."
                            value={data.deskripsi}
                            onChange={e => set("deskripsi", e.target.value)}
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Berat (gram)</label>
                        <input
                            style={s.input}
                            type="number"
                            placeholder="Contoh: 5"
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
                            placeholder="Contoh: 10"
                            min="0"
                            value={data.stok}
                            onChange={e => set("stok", e.target.value)}
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Harga Pokok (Rp)</label>
                        <input
                            style={s.input}
                            placeholder="Contoh: 1.500.000"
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
                            placeholder="Contoh: 2.000.000"
                            value={data.harga}
                            onChange={e => {
                                const raw = e.target.value.replace(/\D/g, "");
                                set("harga", formatRupiah(raw));
                            }}
                        />
                    </div>

                    <div style={s.inputWrap}>
                        <label style={s.label}>Gambar Produk</label>

                        {preview && (
                            <div style={s.previewWrap}>
                                <img src={preview} alt="Preview produk" style={s.previewImg} />
                                <button type="button" style={s.btnRemove} onClick={removeImage}>
                                    ✕ Hapus
                                </button>
                            </div>
                        )}

                        <div style={s.fileWrap}>
                            <button type="button" style={s.btnFile} onClick={() => galleryRef.current.click()}>
                                🖼️ Galeri
                            </button>
                            <button type="button" style={s.btnCamera} onClick={openCamera}>
                                📷 Kamera
                            </button>
                            <span style={s.fileNameText}>{fileName}</span>
                        </div>

                        {/* Pilih dari galeri / file manapun */}
                        <input
                            ref={galleryRef}
                            type="file"
                            accept="image/*"
                            style={{ display: "none" }}
                            onChange={e => handleFilePicked(e.target.files[0])}
                        />
                    </div>

                    <div style={s.btnGroup}>
                        <button type="button" style={s.btnBack} onClick={() => router.push("/")}>
                            ← Kembali
                        </button>
                        <button type="submit" style={s.btnSubmit} disabled={loading}>
                            {loading ? "⏳ Menyimpan..." : "💾 Simpan Produk"}
                        </button>
                    </div>
                </form>
            </div>

            {/* ── Modal Kamera Live (webcam laptop / kamera HP) ── */}
            {cameraOpen && (
                <div style={s.modalOverlay} onClick={e => { if (e.target === e.currentTarget) closeCamera(); }}>
                    <div style={s.modalCard}>
                        <div style={s.modalVideoWrap}>
                            {/* Video SELALU di-render begitu modal terbuka, supaya ref-nya
                                tersedia secepat mungkin untuk effect di atas */}
                            <video
                                ref={videoCallbackRef}
                                style={{ ...s.modalVideo, visibility: cameraReady && !cameraError ? "visible" : "hidden" }}
                                autoPlay
                                playsInline
                                muted
                            />

                            {cameraError ? (
                                <div style={s.cameraErrorOverlay}>⚠️ {cameraError}</div>
                            ) : !cameraReady ? (
                                <div style={s.cameraStatusOverlay}>⏳ Membuka kamera... (izinkan akses jika diminta browser)</div>
                            ) : null}
                        </div>

                        <div style={s.modalBtnGroup}>
                            <button type="button" style={s.btnCloseModal} onClick={closeCamera}>
                                ✕ Batal
                            </button>
                            <button
                                type="button"
                                style={cameraReady && !cameraError ? s.btnCapture : s.btnCaptureDisabled}
                                onClick={takePhoto}
                                disabled={!cameraReady || !!cameraError}
                            >
                                📸 Ambil Foto
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Canvas tersembunyi untuk proses snapshot dari video */}
            <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>
    );
}