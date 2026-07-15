-- 1. Tabel tenants (toko)
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama_toko VARCHAR(100) NOT NULL,
    domain VARCHAR(100) UNIQUE,
    aktif BOOLEAN DEFAULT TRUE,
    dibuat_pada TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabel users (pengguna per toko)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    username VARCHAR(50) NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) CHECK (role IN ('owner', 'kasir', 'manajer')),
    dibuat_pada TIMESTAMPTZ DEFAULT now(),
    UNIQUE (tenant_id, username)
);

-- 3. Tabel products (produk per toko)
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    kode_produk VARCHAR(50) NOT NULL,
    nama VARCHAR(100) NOT NULL,
    harga NUMERIC(12,2) NOT NULL CHECK (harga >= 0),
    stok INT DEFAULT 0,
    dibuat_pada TIMESTAMPTZ DEFAULT now(),
    UNIQUE (tenant_id, kode_produk)
);

-- 4. Tabel transactions (transaksi penjualan)
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    total NUMERIC(12,2) NOT NULL,
    metode_pembayaran VARCHAR(20),
    catatan TEXT,
    dibuat_pada TIMESTAMPTZ DEFAULT now()
);

-- 5. Tabel transaction_items (detail item transaksi)
CREATE TABLE transaction_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),
    quantity INT NOT NULL CHECK (quantity > 0),
    harga_satuan NUMERIC(12,2) NOT NULL,
    subtotal NUMERIC(12,2) GENERATED ALWAYS AS (quantity * harga_satuan) STORED
);

-- Indeks untuk performa
CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_products_tenant ON products(tenant_id);
CREATE INDEX idx_transactions_tenant ON transactions(tenant_id);
CREATE INDEX idx_transaction_items_transaction ON transaction_items(transaction_id);