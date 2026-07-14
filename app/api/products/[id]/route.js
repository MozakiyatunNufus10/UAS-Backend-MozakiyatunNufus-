import { connectDB } from "@/lib/mongodb";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

// GET by ID
export async function GET(req, { params }) {
    try {
        const { id } = await params;

        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        const { db } = await connectDB();
        const data = await db.collection("Products").findOne({ _id: new ObjectId(id) });

        if (!data) {
            return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
        }

        return NextResponse.json({ ...data, _id: data._id.toString() });

    } catch (err) {
        console.error("GET error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// UPDATE - support JSON dan FormData (kalau ada gambar baru)
export async function PUT(req, { params }) {
    try {
        const { id } = await params;

        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        const { db } = await connectDB();
        const contentType = req.headers.get("content-type") || "";

        let updateData = {};

        if (contentType.includes("multipart/form-data")) {
            // Ada upload gambar baru
            const formData = await req.formData();

            updateData = {
                id_produk: formData.get("id_produk"),
                nama: formData.get("nama"),
                deskripsi: formData.get("deskripsi") || "",
                berat: Number(formData.get("berat") || 0),
                stok: Number(formData.get("stok") || 0),
                harga: Number(formData.get("harga") || 0),
                harga_pokok: Number(formData.get("harga_pokok") || 0),
            };

            const file = formData.get("gambar");
            if (file && file.name && file.size > 0) {
                const bytes = await file.arrayBuffer();
                const buffer = Buffer.from(bytes);

                const uploadDir = path.join(process.cwd(), "public", "uploads");
                try { await mkdir(uploadDir, { recursive: true }); } catch (e) { }

                const filename = Date.now() + "-" + file.name.replace(/\s+/g, "_");
                await writeFile(path.join(uploadDir, filename), buffer);
                updateData.gambar = `/uploads/${filename}`;
            }
        } else {
            // JSON biasa (tanpa gambar baru)
            updateData = await req.json();
            // Hapus _id kalau ada di body
            delete updateData._id;
        }

        await db.collection("Products").updateOne(
            { _id: new ObjectId(id) },
            { $set: updateData }
        );

        return NextResponse.json({ message: "Data berhasil diupdate" });

    } catch (err) {
        console.error("PUT error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}

// DELETE
export async function DELETE(req, { params }) {
    try {
        const { id } = await params;

        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
        }

        const { db } = await connectDB();
        await db.collection("Products").deleteOne({ _id: new ObjectId(id) });

        return NextResponse.json({ message: "Data berhasil dihapus" });

    } catch (err) {
        console.error("DELETE error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}