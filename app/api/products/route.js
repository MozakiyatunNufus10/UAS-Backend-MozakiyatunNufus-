import { connectDB } from "@/lib/mongodb";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

// GET semua produk
export async function GET() {
    try {
        const { Products } = await connectDB();
        const data = await Products.find({}).sort({ createdAt: -1 }).toArray();

        // Convert ObjectId ke string biar bisa di-serialize JSON
        const serialized = data.map(item => ({
            ...item,
            _id: item._id.toString(),
        }));

        return Response.json(serialized);
    } catch (error) {
        console.error("GET ALL ERROR:", error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}

// POST tambah produk baru
export async function POST(req) {
    try {
        const formData = await req.formData();

        const id_produk = formData.get("id_produk");
        const nama = formData.get("nama");

        if (!id_produk || !nama) {
            return Response.json({ success: false, error: "Kode & Nama wajib diisi" }, { status: 400 });
        }

        const deskripsi = formData.get("deskripsi") || "";
        const berat = Number(formData.get("berat") || 0);
        const stok = Number(formData.get("stok") || 0);
        const harga = Number(formData.get("harga") || 0);
        const harga_pokok = Number(formData.get("harga_pokok") || 0);
        const file = formData.get("gambar");

        let filename = null;

        if (file && file.name && file.size > 0) {
            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);

            const uploadDir = path.join(process.cwd(), "public", "uploads");

            // Buat folder uploads kalau belum ada
            try {
                await mkdir(uploadDir, { recursive: true });
            } catch (e) {
                // folder sudah ada, skip
            }

            filename = Date.now() + "-" + file.name.replace(/\s+/g, "_");
            await writeFile(path.join(uploadDir, filename), buffer);
        }

        const { Products } = await connectDB();

        await Products.insertOne({
            id_produk,
            nama,
            deskripsi,
            berat,
            stok,
            harga,
            harga_pokok,
            gambar: filename ? `/uploads/${filename}` : null,
            createdAt: new Date(),
        });

        return Response.json({ success: true });

    } catch (error) {
        console.error("POST ERROR:", error);
        return Response.json({ success: false, error: error.message }, { status: 500 });
    }
}