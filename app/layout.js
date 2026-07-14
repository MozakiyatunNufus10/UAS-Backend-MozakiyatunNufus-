export const metadata = {
    title: "Toko Emas",
    description: "Manajemen Produk Toko Emas",
};

export default function RootLayout({ children }) {
    return (
        <html lang="id">
            <body style={{ margin: 0, padding: 0 }}>
                {children}
            </body>
        </html>
    );
}
