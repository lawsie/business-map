# Community Business Map

A map of local businesses. Businesses add themselves through a short form, an approver reviews each one, and approved businesses appear as pins with a short description.

- **Public map:** `index.html`. Search, category filters, and an "Add your business" form with place search and a draggable pin.
- **Approver page:** `admin.html`. Sign in, then approve, reject, unpublish or delete submissions.
- **No build step, no server.** Plain HTML/CSS/JS on any static host. Data lives in a free [Supabase](https://supabase.com) project.

If `js/config.js` has no Supabase details, the site runs in **preview mode** with a few example businesses, so you can see how it looks straight away.

---

## Setup (about 15 minutes)

### 1. Create the database
1. Sign up at [supabase.com](https://supabase.com) and create a new project (the free tier is plenty).
2. Open **SQL Editor**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.

### 2. Lock down sign-ups and add an approver
1. Go to **Authentication → Sign In / Providers** and turn **off** "Allow new users to sign up". Only people you add can sign in.
2. Go to **Authentication → Users → Add user → Create new user**. Enter the approver's email and a password, and tick "Auto confirm user".
3. In **SQL Editor**, run the following with that email:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'approver@example.com';
   ```
   Repeat steps 2 and 3 for each approver.

### 3. Connect the site
In Supabase, open **Project Settings → API** (or **Connect**). Copy the **Project URL** and the **anon / publishable key** into [`js/config.js`](js/config.js):

```js
supabaseUrl: 'https://abcdefgh.supabase.co',
supabaseAnonKey: 'eyJ...',
```

The anon key is meant to be public. The database rules only let visitors **add** pending submissions and **read** approved businesses. **Never** put the `service_role` key in this file.

### Optional: add example businesses
To see some pins while testing, run [`supabase/seed.sql`](supabase/seed.sql) in the SQL Editor. It adds four made-up, already-approved businesses. The file also has a one-line `delete` to remove them before launch.

You can also change the map's starting point, the zoom level and the category list in `config.js`.

### 4. Publish
**GitHub Pages:** push this repo to GitHub, then go to **Settings → Pages → Deploy from a branch → `main` / root**. Your site will be at `https://<you>.github.io/<repo>/` and the approver page at `.../admin.html`.

**Netlify (alternative):** drag the project folder onto [app.netlify.com/drop](https://app.netlify.com/drop).

---

## Day to day
- New submissions wait under **Pending** on `admin.html`. **Approve** puts them on the map straight away.
- **Live** businesses can be unpublished (back to Pending) or deleted.
- To edit a listing's text, open **Table Editor → businesses** in Supabase and change the row there.

## Customising
- **Name and wording:** edit the header, hero and footer text in `index.html` and `admin.html`.
- **Colours and fonts:** edit the variables at the top of [`css/styles.css`](css/styles.css). The palette follows buildbelong.com.
- **Categories:** edit the list in `config.js`. Existing listings keep their old category, and it still shows as a filter.

## Running locally
Browsers block ES modules on `file://`, so serve the folder:
```sh
npx serve .            # or: python -m http.server 8000
```

## Privacy
The site is designed to collect as little personal data as possible:
- **Only public details are stored:** business name, category, description, an optional website link and a map pin. There are no email addresses, phone numbers or street addresses.
- **The search box isn't saved.** The place search in the form only positions the pin, and what's typed there is never stored.
- **The form says it's public.** It tells people everything they enter will be shown on the map, and asks home-based businesses to pin their town or village rather than their house.
- **What remains:** for sole traders, a listing can still count as information about a person, even though they chose to publish it. Like any website, the hosting providers (Supabase, GitHub Pages or Netlify) also keep short-lived technical logs that include visitors' IP addresses.

## Notes
- Place search uses OpenStreetMap's free [Nominatim](https://nominatim.org) service. It's fine for occasional sign-ups, and businesses can always click the map instead.
- Map tiles are © OpenStreetMap contributors and © CARTO.
- Supabase pauses free projects after about a week with no activity. Visiting the site wakes it up again, or you can restore the project from the dashboard.
