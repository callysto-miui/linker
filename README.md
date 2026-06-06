# OneLink — One-Time Secret URL Masker

A self-hosted service that creates one-time masked links. The real URL is **never shown** in the visitor's address bar.

## How It Works

1. You paste your real URL → get a masked token link
2. You share the token link
3. When opened, the real site loads inside a full-screen iframe
4. The token is **immediately destroyed** — can never be visited again
5. The address bar always shows `yoursite.com/v/abc123`, never the real URL

---

## Deploy on Render.com (Free)

### Step 1 — Push to GitHub

1. Create a new GitHub repository
2. Upload all these files:
   ```
   server.js
   package.json
   public/
     index.html
     burned.html
   ```
3. Push to main branch

### Step 2 — Create a Web Service on Render

1. Go to [https://render.com](https://render.com) and sign up / log in
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub account and select your repository
4. Fill in these settings:

   | Setting | Value |
   |---|---|
   | **Name** | `onelink` (or anything you like) |
   | **Region** | Choose closest to you |
   | **Branch** | `main` |
   | **Runtime** | `Node` |
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |
   | **Instance Type** | `Free` |

5. Click **"Create Web Service"**
6. Wait ~2 minutes for the build to complete
7. Your app will be live at: `https://onelink.onrender.com` (or your chosen name)

---

## ⚠️ Notes

- **Free Render tier spins down** after 15 minutes of inactivity. First request after sleep takes ~30 seconds to wake up. Upgrade to a paid plan to avoid this.
- Links are stored **in-memory** — they are lost if the server restarts. For production use, add a database like Redis or PostgreSQL.
- Some sites block iframes (Google, Facebook, etc.) — those will show a blank frame. This is a browser security restriction, not a bug.

---

## Local Development

```bash
npm install
npm start
# Open http://localhost:3000
```
