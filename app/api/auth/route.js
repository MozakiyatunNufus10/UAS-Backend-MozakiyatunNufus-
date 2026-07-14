import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDB } from '@/lib/mongodb';

const JWT_SECRET = process.env.JWT_SECRET || 'rahasia_toko_emas_berkah';

export async function POST(request) {
    try {
        const { db } = await connectDB();
        const Users = db.collection('users');

        const body = await request.json();
        const { action, email, password, nama, noHp } = body;

        // ── REGISTER ──────────────────────────────────────────────────────────────
        if (action === 'register') {
            if (!nama || !email || !password) {
                return NextResponse.json(
                    { message: 'Nama, email, dan password wajib diisi' },
                    { status: 400 }
                );
            }

            if (password.length < 8) {
                return NextResponse.json(
                    { message: 'Password minimal 8 karakter' },
                    { status: 400 }
                );
            }

            const existing = await Users.findOne({ email: email.toLowerCase() });
            if (existing) {
                return NextResponse.json(
                    { message: 'Email sudah terdaftar, silakan login' },
                    { status: 400 }
                );
            }

            const hashed = await bcrypt.hash(password, 10);
            const result = await Users.insertOne({
                nama,
                email: email.toLowerCase(),
                noHp: noHp || '',
                password: hashed,
                role: 'pelanggan',
                createdAt: new Date(),
            });

            const token = jwt.sign(
                { id: result.insertedId, email: email.toLowerCase(), role: 'pelanggan' },
                JWT_SECRET,
                { expiresIn: '7d' }
            );

            return NextResponse.json({
                message: 'Registrasi berhasil',
                token,
                user: { id: result.insertedId, nama, email: email.toLowerCase(), role: 'pelanggan' },
            }, { status: 201 });
        }

        // ── LOGIN ─────────────────────────────────────────────────────────────────
        if (action === 'login') {
            if (!email || !password) {
                return NextResponse.json(
                    { message: 'Email dan password wajib diisi' },
                    { status: 400 }
                );
            }

            const user = await Users.findOne({ email: email.toLowerCase() });
            if (!user) {
                return NextResponse.json(
                    { message: 'Email atau password salah' },
                    { status: 401 }
                );
            }

            const valid = await bcrypt.compare(password, user.password);
            if (!valid) {
                return NextResponse.json(
                    { message: 'Email atau password salah' },
                    { status: 401 }
                );
            }

            const token = jwt.sign(
                { id: user._id, email: user.email, role: user.role },
                JWT_SECRET,
                { expiresIn: '7d' }
            );

            return NextResponse.json({
                message: 'Login berhasil',
                token,
                user: { id: user._id, nama: user.nama, email: user.email, role: user.role },
            });
        }

        return NextResponse.json({ message: 'Action tidak valid' }, { status: 400 });

    } catch (err) {
        console.error('Auth error:', err);
        return NextResponse.json(
            { message: 'Terjadi kesalahan server: ' + err.message },
            { status: 500 }
        );
    }
}