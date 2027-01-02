# Written by Omar

A public storytelling site with a private writing dashboard.
Next.js on Vercel, with Supabase for the database, images and admin login.

| Address | What it is |
| --- | --- |
| `/` | Home page |
| `/library` | All published books |
| `/about` | About Omar |
| `/book/book-title` | One book and its chapters |
| `/read/book-title/chapter-1` | Reading page |
| `/resume` | Resume, linked quietly from the copyright line once switched on |
| `/admin` | Sign-in and dashboard, for the administrator only |

## Put it online

Do the steps in this order. You need free accounts on GitHub, Supabase and Vercel.

### 1. Supabase: database, images and login

1. At supabase.com, create a project. Choose a region near your readers. Supabase asks for a
   database password: keep it somewhere safe. The site itself never needs it.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and run it. This creates the tables,
   the access rules and the image storage.
3. In a new query, paste all of `supabase/comments.sql` and run it. This adds readers' comments.
   Then do the same with `supabase/resume.sql`, which adds the resume page.
4. Open **Authentication > Users > Add user > Create new user**. Enter your email and a long,
   unique password, and tick **Auto Confirm User**.
5. Back in **SQL Editor**, paste `supabase/make-admin.sql`, replace `you@example.com` with your
   email, and run it. It should answer "Administrator added".
6. In the **Authentication** settings, turn off **Allow new users to sign up**. (The site stays
   safe either way: only accounts in the `admins` table can change or see private work.)
7. Copy the **Project URL** and the **publishable key**. Both are in the project's **Connect**
   dialog, and keys are also under **Settings > API Keys**.
   Do not use the secret or `service_role` key. This project never needs it.

### 2. GitHub: the code

Create a new empty repository called `written-by-omar`. It can be private. Then, in this folder:

```
git init -b main
git add .
git commit -m "Written by Omar"
git remote add origin https://github.com/YOUR-NAME/written-by-omar.git
git push -u origin main
```

`.gitignore` keeps `.env` files out of GitHub.

### 3. Vercel: hosting

1. At vercel.com, choose **Add New > Project** and import the repository. Vercel detects Next.js;
   leave the build settings alone.
2. Before deploying, add these **Environment Variables**:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL from step 1 |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key from step 1 |
   | `NEXT_PUBLIC_SITE_URL` | Your public address, such as `https://written-by-omar.vercel.app` |

3. Deploy. Vercel gives you the public address, with HTTPS already on.
4. If the address differs from `NEXT_PUBLIC_SITE_URL`, correct the variable and **redeploy**.
   These values are built into the site, so any change needs a redeploy.
5. In **Settings > Deployment Protection**, make sure the production address is not protected.
   Otherwise visitors are asked to log in to Vercel.

From now on, every push to `main` deploys by itself. Writing and publishing never needs a deploy.

### 4. Password reset emails

In Supabase, open **Authentication > URL Configuration**. Set **Site URL** to your public address
and add `https://YOUR-ADDRESS/admin/confirm` under **Redirect URLs**.

### 5. Your own domain (optional)

Add it in Vercel under **Settings > Domains**. Then update `NEXT_PUBLIC_SITE_URL`, redeploy, and
update the two addresses in step 4.

## Check that it works

Public site, in a private/incognito window:

- [ ] The home page opens without any login, and the address starts with `https://`
- [ ] `/library` lists your published books
- [ ] A book link and a chapter link both open directly, and survive a refresh
- [ ] The cover and chapter images load, on a phone too
- [ ] `/sitemap.xml` shows your real address, not `localhost`

Admin:

- [ ] `/admin` in a private window shows only the sign-in form
- [ ] A wrong password is refused, and your own works
- [ ] A new draft book gives "This page isn't here" in the private window
- [ ] After you publish the book and a chapter, both open there
- [ ] "Forgot your password?" sends an email whose link lets you set a new one

## Comments

Readers can comment on any published chapter without an account. The first time they do, they are
given a flower name that no other reader has, such as Magnolia. Comments appear straight away.

- The name belongs to that browser. On another device, or after clearing site data, the same person
  gets a new flower.
- In **/admin > Comments** you can delete a comment, block a reader, or close comments everywhere.
- To slow spam, the database limits how fast one internet address can post. It keeps a scrambled
  copy of the address for about a day, never the address itself.

## Good to know

- **Drafts** save themselves as you write. **Published chapters** change only when you press
  **Update**, so readers never see a half-finished edit.
- Reordering chapters changes their numbers, and so their links.
- Images go into public storage under long random names. Someone would need the exact link to see
  an image from a draft, but don't upload anything that must stay secret.
- **Supabase's free plan pauses a project after about a week of low activity**, which would stop the
  dashboard and, before long, the site. You can resume it from the Supabase dashboard. Paid plans
  are not paused, and include daily backups. On the free plan, keep your own copy of your manuscripts.

## Working on the code

```
cp .env.example .env.local   # then fill it in
npm install
npm run dev                  # http://localhost:3000
```

`npm run typecheck` and `npm run build` should both pass before you push.
