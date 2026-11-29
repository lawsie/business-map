// ---------------------------------------------------------------------
// Site configuration: the only file you need to edit to go live.
// ---------------------------------------------------------------------
// Find these in Supabase > Project Settings > API.
// The anon key is designed to be public; Row Level Security protects the data.
// Leave them empty to preview the site with demo businesses.

export const config = {
  supabaseUrl: "https://kpxzxwdehzkvraojmwpe.supabase.co",
  supabaseAnonKey: "sb_publishable_mUe0jTSdqIwv1i7RrbJXTQ_83EjPDlB",

  // Where the map opens (Witney, West Oxfordshire) and how far zoomed in.
  mapCenter: [51.785, -1.485],
  mapZoom: 11,

  // Address search is limited to this country (ISO code) for better matches.
  geocodeCountry: "gb",

  // Categories businesses can choose from (also used as map filters).
  categories: [
    "Food & Drink",
    "Shops & Makers",
    "Health & Wellbeing",
    "Creative",
    "Professional Services",
    "Trades & Home",
    "Hospitality & Stays",
    "Other",
  ],
};
