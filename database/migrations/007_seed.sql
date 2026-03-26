-- Default categories
INSERT INTO categories (name, type) VALUES
  ('T-Shirts', 'clothing_footwear'),
  ('Trousers', 'clothing_footwear'),
  ('Dresses', 'clothing_footwear'),
  ('Shoes', 'clothing_footwear'),
  ('Jackets', 'clothing_footwear'),
  ('Blankets', 'home_textiles'),
  ('Bedsheets', 'home_textiles'),
  ('Pillows', 'home_textiles'),
  ('Carpets', 'home_textiles');

-- Default admin user (password: Admin@1234)
INSERT INTO users (name, email, password_hash, role) VALUES (
  'System Admin',
  'admin@retailpos.com',
  '$2a$10$Xk9Q2zL8mN3pT7vR1wY0uOeJ5fH6gI4kD8sA2bC9nM1oP3qW7eL5i',
  'admin'
);