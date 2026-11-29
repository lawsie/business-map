-- =====================================================================
-- Example businesses (all made up) so the map isn't empty while testing.
-- Run in Supabase > SQL Editor after schema.sql.
--
-- To remove them before launch, run:
--   delete from public.businesses where name in
--     ('The Little Loaf', 'Windrush Yoga Studio', 'Cotswold Clay Co.', 'Hedgerow Studio');
-- =====================================================================

insert into public.businesses (name, category, description, website, lat, lng, status, reviewed_at)
values
  ('The Little Loaf', 'Food & Drink',
   'Small-batch sourdough, cardamom buns and proper coffee. Baked before dawn, gone by lunch.',
   null, 51.7856, -1.4857, 'approved', now()),
  ('Windrush Yoga Studio', 'Health & Wellbeing',
   'Gentle and vinyasa classes in a light-filled studio by the river. Beginners very welcome.',
   null, 51.7905, -1.4835, 'approved', now()),
  ('Cotswold Clay Co.', 'Shops & Makers',
   'Hand-thrown stoneware made in our Burford workshop, plus weekend pottery taster sessions.',
   null, 51.8087, -1.6363, 'approved', now()),
  ('Hedgerow Studio', 'Creative',
   'Brand design and illustration for independent businesses who want to look like themselves.',
   null, 51.9418, -1.5458, 'approved', now());
