-- ============================================================================
-- FoodLoop – Seed Data (Food Categories)
-- Run after migrations 001–004.
-- Note: User accounts should be registered via Auth or created via Supabase Dashboard.
-- To promote a registered user to Admin securely, run in Supabase SQL Editor:
--   UPDATE public.profiles SET role = 'admin', verification_status = 'verified' WHERE email = 'your-admin@example.com';
-- ============================================================================

INSERT INTO public.food_categories (category_name, description, icon)
VALUES
  ('Cooked Meals', 'Freshly prepared hot meals, rice bowls, curries, and plated dishes.', 'utensils'),
  ('Bakery & Pastries', 'Bread loaves, croissants, muffins, and baked goods.', 'croissant'),
  ('Fruits & Vegetables', 'Fresh seasonal produce, leafy greens, and whole fruits.', 'apple'),
  ('Dairy & Beverages', 'Milk, yogurt, cheese, packaged juices, and sealed drinks.', 'milk'),
  ('Dry Grains & Staples', 'Rice, lentils, flour, pasta, and sealed dry pantry items.', 'wheat'),
  ('Packaged & Canned', 'Sealed packaged meals, snacks, and shelf-stable goods.', 'package'),
  ('Event & Catering Surplus', 'Hygienically stored bulk food from conferences, weddings, and banquets.', 'sparkles')
ON CONFLICT (category_name) DO UPDATE SET
  description = EXCLUDED.description,
  icon = EXCLUDED.icon;
