-- OPTIONAL. Run once in the Supabase SQL Editor if your shop already has the original 22 products.
-- It clears the old stock-photo links so those products show the matching category/subcategory illustrations
-- (a bra picture for Bras, a swimsuit for Swimwear, and so on).
-- It only touches products whose picture is one of the original Pexels links. Photos you uploaded yourself
-- (stored in your own Supabase storage) are left alone.

update public.products
   set image_url = null
 where image_url like 'https://images.pexels.com/%';
