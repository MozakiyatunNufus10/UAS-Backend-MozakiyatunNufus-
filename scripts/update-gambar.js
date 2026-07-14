// scripts/update-gambar.js
// Jalankan: node scripts/update-gambar.js

const { MongoClient } = require("mongodb");

const uri = "mongodb://localhost:27017/toko_emas";

const mapping = [
    { nama: "Cincin Solitaire", gambar: "/uploads/Cincin_Solitaire.jpeg" },
    { nama: "Cincin Couple", gambar: "/uploads/Cincin_Couple.jpeg" },
    { nama: "Cincin Polos", gambar: "/uploads/Cincin_Polos.jpeg" },
    { nama: "Gelang Rantai", gambar: "/uploads/Gelang_Rantai.jpeg" },
    { nama: "Gelang Polos", gambar: "/uploads/Gelang_Polos.jpeg" },
    { nama: "Gelang Keroncongan", gambar: "/uploads/Gelang_Keroncongan.jpeg" },
    { nama: "Kalung Choker", gambar: "/uploads/Kalung_Choker.jpeg" },
    { nama: "Kalung Rantai", gambar: "/uploads/Kalung_Rantai.jpeg" },
    { nama: "Kalung Custom", gambar: "/uploads/Kalung_Custom_Nam.jpeg" },
    { nama: "Anting Drop", gambar: "/uploads/Anting_Drop.jpeg" },
    { nama: "Anting Tusuk", gambar: "/uploads/Anting_Tusuk.jpeg" },
];

async function main() {
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db("toko_emas");

    for (const item of mapping) {
        const result = await db.collection("Products").updateOne(
            { nama: item.nama },
            { $set: { gambar: item.gambar } }
        );
        console.log(`✅ ${item.nama} → ${item.gambar} (matched: ${result.matchedCount})`);
    }

    await client.close();
    console.log("\n✅ Semua gambar berhasil diupdate!");
}

main().catch(console.error);
