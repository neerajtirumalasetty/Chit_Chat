# Deployment Guide

Full deployment takes about 20–30 minutes end-to-end.

---

## Step 1 — MongoDB Atlas (free M0 cluster)

1. Go to https://cloud.mongodb.com and sign up / log in.
2. Create a new **free M0 cluster** (any region is fine, pick one close to your Render region).
3. **Database Access** → Add New Database User → username + strong password (save these).
4. **Network Access** → Add IP Address → **Allow Access from Anywhere** (`0.0.0.0/0`).
   - Render uses dynamic IPs, so you can't whitelist a specific IP — `0.0.0.0/0` is standard practice for Render-hosted backends.
5. **Connect** (on your cluster) → **Compass** → copy the connection string.
   Replace `<password>` with the password you just created.
   Final format: `mongodb+srv://user:pass@cluster0.abc123.mongodb.net/chat-app?retryWrites=true&w=majority`

---

## Step 2 — Cloudinary (free tier)

1. Sign up at https://cloudinary.com.
2. From the Dashboard, note your **Cloud Name**, **API Key**, and **API Secret**.

---

## Step 3 — Generate JWT secrets

Run this locally twice to generate two different secrets:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

One for `JWT_SECRET`, one for `JWT_REFRESH_SECRET`. Keep these somewhere safe.

---

## Step 4 — Deploy backend to Render

1. Push your project to GitHub (or GitLab).
2. Go to https://render.com → **New** → **Web Service**.
3. Connect your repo and set:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** Free
4. Under **Environment Variables**, add ALL of the following
   (do NOT commit your `.env` file — set these in the Render dashboard):

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | your Atlas connection string |
   | `JWT_SECRET` | first random hex string |
   | `JWT_REFRESH_SECRET` | second random hex string |
   | `JWT_ACCESS_EXPIRES` | `15m` |
   | `JWT_REFRESH_EXPIRES` | `7d` |
   | `CLOUDINARY_CLOUD_NAME` | from Cloudinary dashboard |
   | `CLOUDINARY_API_KEY` | from Cloudinary dashboard |
   | `CLOUDINARY_API_SECRET` | from Cloudinary dashboard |
   | `CLIENT_URL` | leave blank for now — fill in after Step 5 |

5. Click **Create Web Service**. Wait for the first deploy (3–5 min).
6. Once live, test: `https://your-backend.onrender.com/api/health` should return `{"status":"ok"}`.

---

## Step 5 — Deploy frontend to Vercel

1. Go to https://vercel.com → **New Project** → import your repo.
2. Set **Root Directory** to `frontend`.
3. Vercel auto-detects Vite — build settings will be correct automatically.
4. Under **Environment Variables**, add:

   | Key | Value |
   |---|---|
   | `VITE_API_URL` | `https://your-backend.onrender.com/api` |
   | `VITE_SOCKET_URL` | `https://your-backend.onrender.com` |

5. Click **Deploy**. Wait ~1 min.
6. Note your Vercel URL (e.g. `https://chat-app-neeraj.vercel.app`).

---

## Step 6 — Wire CORS (the step people always forget)

Go back to **Render** → your backend service → **Environment** and set:

```
CLIENT_URL=https://chat-app-neeraj.vercel.app
```

Then **Manual Deploy** → **Deploy latest commit** so the server restarts with the updated CORS config.

Without this step, your frontend will get blocked by CORS on every API request.

---

## Step 7 — Verify end-to-end

1. Open your Vercel URL in two different browser tabs (or two different browsers).
2. Register two accounts.
3. In tab 1, start a conversation with the user from tab 2.
4. Send a message — it should appear in tab 2 in real time.
5. Check that on a hard refresh (Ctrl+R / Cmd+R), you're still logged in — this confirms the httpOnly cookie + refresh-token persistent login is working.

---

## Common issues

**"CORS error" on login/register**
→ `CLIENT_URL` env var on Render is wrong or not set. Double-check it matches your Vercel URL exactly (no trailing slash).

**"Failed to connect" / socket disconnects immediately**
→ On Render free tier the server spins down after 15 min of inactivity. The first request after a cold start takes 20–30s. The app handles this with generous reconnection timeouts — just wait.

**Login works but refresh fails after page reload**
→ The refresh cookie has `sameSite: "none"` and `secure: true` in production. Both your backend and frontend must be on `https://` (not `http://`) — both Render and Vercel enforce HTTPS by default, so this should be fine.

**Media uploads fail**
→ Check your Cloudinary credentials in the Render dashboard. Also confirm the file is under 25MB and one of the supported types (image, video, audio, pdf, doc, txt).

**"Module not found" on first Render deploy**
→ Make sure the **Root Directory** in Render is set to `backend` (not the project root).

---

## Re-deploying after code changes

**Backend** — push to GitHub, Render auto-deploys (or click Manual Deploy in the dashboard).

**Frontend** — push to GitHub, Vercel auto-deploys.

If you change `CLIENT_URL` or any env var, you need to trigger a redeploy manually on Render since env-only changes don't automatically restart the server.
