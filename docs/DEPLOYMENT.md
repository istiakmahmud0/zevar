# Deployment Guide — Zevar Staging (Vercel + Neon)

এই গাইড অনুসরণ করে প্রজেক্টটি **ফ্রি তে** staging এ ডিপ্লয় করা যাবে:

- **Vercel** (Hobby plan — ফ্রি) → Next.js অ্যাপ হোস্ট করবে
- **Neon** (Free plan — ফ্রি) → PostgreSQL ডাটাবেজ দেবে

Branch স্ট্রাকচার: `development` (কাজ) → merge → `staging` (Vercel এখান থেকে deploy করে) → merge → `main` (ফাইনাল)।

---

## ধাপ ১ — Neon ডাটাবেজ তৈরি

1. [neon.com](https://neon.com) এ যান → **Continue with GitHub** দিয়ে sign up
2. **Create project** → নাম দিন `zevar-staging` → Region: **Singapore (ap-southeast-1)**
   (বাংলাদেশ থেকে সবচেয়ে কাছের region)
3. Project dashboard থেকে **connection string** copy করুন। দুইটা জিনিস খেয়াল করুন:
   - **Pooled URL** — host-এ `-pooler` লেখা থাকে → এটা **Vercel-এ** বসাবেন (অ্যাপের জন্য)
   - **Direct URL** — `-pooler` ছাড়া → এটা **migrate/seed চালানোর সময়** ব্যবহার করবেন

> Neon free tier: 0.5GB স্টোরেজ, অ্যাপ idle থাকলে compute বন্ধ হয়ে যায় — কিছুক্ষণ পর
> প্রথম request-এ ~১ সেকেন্ড দেরি হতে পারে। এটা স্বাভাবিক।

---

## ধাপ ২ — ডাটাবেজে schema + seed (local থেকে একবারই)

Local machine-এর terminal থেকে (project root-এ, Git Bash):

```bash
# schema তৈরি (DIRECT url দিয়ে — -pooler ছাড়া)
DATABASE_URL="<neon-direct-url>" pnpm db:push

# admin + সম্পূর্ণ catalog seed (৫২ প্রোডাক্ট, ক্যাটাগরি, homepage sections সব)
DATABASE_URL="<neon-direct-url>" pnpm db:seed
```

- `.env.local` এ কিছু বদলাতে হবে না — command-এর সামনে দেওয়া `DATABASE_URL`
  ওটাকে override করে (local dev আগের মতোই Docker Postgres ব্যবহার করবে)
- Seed করা admin দিয়েই staging-এ login করবেন

---

## ধাপ ৩ — Vercel তে deploy

1. [vercel.com](https://vercel.com) → **Continue with GitHub** দিয়ে sign in
2. **Add New → Project** → `istiakmahmud0/zevar` import করুন
3. Import-এর পরপরই **Settings → Git → Production Branch → `staging`** সেট করুন
   (default ভাবে Vercel `main` ধরে — আপনার deploy আসবে `staging` থেকে)
4. **Settings → Environment Variables** এ যোগ করুন (Environment: Production + Preview দুটোই):

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Neon-এর **pooled** connection string |
   | `AUTH_SECRET` | নতুন generate করুন: `openssl rand -base64 32` (dev-এর ওয়ালা নয়!) |
   | `ADMIN_EMAIL` | seed-এ যেটা দিয়েছেন |
   | `ADMIN_NAME` | seed-এ যেটা দিয়েছেন |
   | `ADMIN_PASSWORD` | seed-এ যেটা দিয়েছেন |
   | `NEXT_PUBLIC_SITE_URL` | প্রথমবার `https://<project>.vercel.app` (deploy-এর পর exact URL বসিয়ে আপডেট করবেন) |

   bKash/Nagad-এর variable গুলো খালি রাখুন — staging-এ Cash on Delivery দিয়ে test করবেন।

5. **Deploy** চাপুন। Build: `next build`, Framework: Next.js — সব auto-detect হবে।

---

## ধাপ ৪ — Verify

- Deploy শেষ হলে `https://<project>.vercel.app` খুলুন → homepage দেখাবে
- `/admin` → seed করা email/password দিয়ে login করুন
- বাংলা গাইড: `/admin/docs`

---

## Deploy-এর পরের workflow

```
development-এ কাজ → commit/push
    ↓ GitHub-এ PR: development → staging, merge করুন
staging-এ push হলেই Vercel নিজে থেকে deploy করবে
    ↓ সব ঠিক থাকলে GitHub-এ: staging → main merge (আপনি করবেন)
```

## জ্ঞাতব্য

- **Vercel Hobby** অফিসিয়ালি non-commercial ব্যবহারের জন্য — staging/demo-র জন্য ঠিক আছে
- Seed demo ডেটা (৩টা demo order, demo customer) সহই staging এ যাবে
- `pnpm db:seed` **TRUNCATE করে আবার সব বসায়** — staging ডেটা মুছে যাবে, সাবধানে চালাবেন
- প্রোডাক্টের ছবিগুলো repo-তেই আছে (`public/products`) — আলাদা upload লাগবে না
