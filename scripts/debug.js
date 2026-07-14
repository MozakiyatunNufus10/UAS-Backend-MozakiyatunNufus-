// scripts/debug-mongo.js
// Jalankan dengan: node scripts/debug-mongo.js
// Script ini mengecek koneksi MongoDB, nama database yang terpakai,
// daftar semua collection, dan isi collection "Products" (apapun huruf besar/kecilnya).

require("dotenv").config({ path: ".env.local" });
const { MongoClient } = require("mongodb");

async function main() {
    const uri = process.env.MONGODB_URI;
    console.log("==============================================");
    console.log("MONGODB_URI dari .env.local:", uri);

    if (!uri) {
        console.error("❌ MONGODB_URI tidak ditemukan. Pastikan file .env.local ada di root project dan script dijalankan dari root project.");
        process.exit(1);
    }

    const client = new MongoClient(uri);

    try {
        await client.connect();
        console.log("✅ Berhasil connect ke MongoDB server.");
    } catch (err) {
        console.error("❌ GAGAL connect ke MongoDB server. Pastikan MongoDB lokal sedang berjalan (service/aplikasi MongoDB).");
        console.error("Detail error:", err.message);
        process.exit(1);
    }

    // Nama db diambil sama seperti di lib/mongodb.js
    const dbNameFromUri = new URL(uri).pathname.replace("/", "");
    console.log("Nama database hasil parsing dari URI:", JSON.stringify(dbNameFromUri));

    const db = client.db(dbNameFromUri || undefined);
    console.log("Database yang dipakai client.db():", db.databaseName);

    // List semua database yang ada di server
    const adminDb = client.db().admin();
    const { databases } = await adminDb.listDatabases();
    console.log("\n📦 Semua database yang ada di server MongoDB ini:");
    databases.forEach((d) => console.log(`   - ${d.name} (${d.sizeOnDisk} bytes)`));

    // List semua collection di database yang dipakai
    const collections = await db.listCollections().toArray();
    console.log(`\n📂 Semua collection di database "${db.databaseName}":`);
    if (collections.length === 0) {
        console.log("   (tidak ada collection sama sekali di database ini)");
    } else {
        collections.forEach((c) => console.log(`   - ${c.name}`));
    }

    // Cek collection "Products" persis seperti yang dipakai kode aplikasi
    const count = await db.collection("Products").countDocuments();
    console.log(`\n🔢 Jumlah dokumen di collection "Products" (persis case-nya): ${count}`);

    if (count > 0) {
        const sample = await db.collection("Products").findOne();
        console.log("📄 Contoh 1 dokumen dari collection Products:");
        console.log(JSON.stringify(sample, null, 2));
    }

    // Cek juga kemungkinan nama collection lain yang mirip (case-insensitive)
    const similar = collections.filter(
        (c) => c.name.toLowerCase() === "products" && c.name !== "Products"
    );
    if (similar.length > 0) {
        console.log("\n⚠️  Ditemukan collection dengan nama mirip tapi beda huruf besar/kecil:");
        for (const c of similar) {
            const n = await db.collection(c.name).countDocuments();
            console.log(`   - "${c.name}" punya ${n} dokumen`);
        }
    }

    console.log("==============================================");
    await client.close();
}

main().catch((err) => {
    console.error("❌ Error tak terduga:", err);
    process.exit(1);
});