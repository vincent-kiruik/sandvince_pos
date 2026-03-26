CREATE TABLE sales(
    id SERIAL PRIMARY KEY,
    cashier_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cash','Mpesa','equity')),
    amount_tendered NUMERIC(10,2),
    change_given NUMERIC(10,2) DEFAULT 0,
    transaction_ref VARCHAR(100),
    total_amount NUMERIC(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('completed','cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

);

CREATE TABLE sale_items(
id SERIAL PRIMARY KEY,
sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
quantity  INTEGER NOT NULL CHECK( quantity >0),
unit_price NUMERIC(10,2) NOT NULL
);