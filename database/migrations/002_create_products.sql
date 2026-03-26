CREATE TABLE categories(
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK(type IN ('clothing_footwear', 'home_textiles'))
);

CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    gender VARCHAR(10) CHECK (gender IN('men', 'women', 'children', 'unisex', 'none')),
    cost_price NUMERIC(10,2) NOT NULL,
    reorder_level INTEGER DEFAULT 3,
    is_active BOOLEAN DEFAULT TRUE,
    create_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP

);
