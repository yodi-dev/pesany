-- Add structured bank transfer & QRIS image fields to stores
ALTER TABLE stores ADD COLUMN bank_name TEXT NOT NULL DEFAULT 'BRI';
ALTER TABLE stores ADD COLUMN bank_account_number TEXT NOT NULL DEFAULT '1234-5678-9012';
ALTER TABLE stores ADD COLUMN bank_account_name TEXT NOT NULL DEFAULT 'Sari Rahayu';
ALTER TABLE stores ADD COLUMN qris_image_url TEXT NOT NULL DEFAULT '';
