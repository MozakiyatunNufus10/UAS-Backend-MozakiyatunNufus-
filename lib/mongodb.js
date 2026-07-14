import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) throw new Error("MONGODB_URI belum diset di .env.local");

let clientPromise;

if (process.env.NODE_ENV === "development") {
    if (!global._mongoClientPromise) {
        const client = new MongoClient(uri);
        global._mongoClientPromise = client.connect();
    }
    clientPromise = global._mongoClientPromise;
} else {
    const client = new MongoClient(uri);
    clientPromise = client.connect();
}

export async function connectDB() {
    const client = await clientPromise;
    const db = client.db("toko_emas");
    const Products = db.collection("Products");
    const Transactions = db.collection("Transactions");
    return { db, Products, Transactions };
}