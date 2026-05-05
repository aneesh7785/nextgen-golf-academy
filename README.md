# Aneesh Dwarsala — Golf Swing AI Portfolio Website

A modern, mobile-responsive portfolio built with **Next.js 14**, **Tailwind CSS**, and **FastAPI backend** for AI golf swing analysis, deployed to **Vercel**.

---

## 📁 Project Structure

```
aneesh-golf-portfolio/
├── app/
│   ├── layout.tsx              # Root layout (Navbar + Footer)
│   ├── globals.css             # Tailwind + custom styles
│   ├── page.tsx                # Home page
│   ├── project/
│   │   └── page.tsx            # Project deep-dive page
│   ├── try-app/
│   │   └── page.tsx            # Try the AI App page (integrated with FastAPI)
│   ├── book/
│   │   └── page.tsx            # Book a Session page (with form)
│   ├── contact/
│   │   └── page.tsx            # Contact page (with form)
│   └── api/
│       ├── book/route.ts       # POST /api/book — booking form handler
│       └── contact/route.ts    # POST /api/contact — contact form handler
├── backend/
│   ├── main.py                 # FastAPI application
│   ├── core/                   # Golf analysis core modules
│   ├── golfdb/                 # ML event detection
│   ├── models/                 # ML models
│   ├── data/                   # Data storage
│   ├── requirements.txt        # Python dependencies
│   └── config.yaml             # Configuration
├── components/
│   └── ui/
│       ├── Navbar.tsx          # Sticky responsive navbar
│       └── Footer.tsx          # Site footer
├── public/                     # Static assets (add images here)
├── .env.local.example          # Environment variable template
├── vercel.json                 # Vercel deployment config
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

---

## 🚀 Running Locally

### Prerequisites
- Node.js 18+ ([download](https://nodejs.org))
- Python 3.8+ ([download](https://python.org))
- npm or yarn

### Steps

```bash
# 1. Clone or unzip the project
cd aneesh-golf-portfolio

# 2. Set up Python backend
cd backend
python -m venv venv
# On Windows: venv\Scripts\activate
# On macOS/Linux: source venv/bin/activate
pip install -r requirements.txt

# 3. Start the FastAPI backend (in background)
python main.py &
# Or: uvicorn main:app --reload --host 0.0.0.0 --port 8000

# 4. Set up Next.js frontend (in new terminal)
cd ..
npm install

# 5. Set up environment variables
cp .env.local.example .env.local
# Edit .env.local and fill in your values (see below)

# 6. Start the Next.js development server
npm run dev

# 7. Open in browser
# Frontend: http://localhost:3000
# Backend API docs: http://localhost:8000/docs
```

---

## 🔧 Environment Variables

Copy `.env.local.example` → `.env.local` and fill in:

| Variable | Description |
|---|---|
| `RESEND_API_KEY` | API key from [resend.com](https://resend.com) (free) |
| `CONTACT_EMAIL` | Your email to receive form submissions |
| `NEXT_PUBLIC_SITE_URL` | Your final deployed domain |

### Backend Configuration

The FastAPI backend includes:
- Golf swing video analysis using MediaPipe pose estimation
- ML-based event detection with GolfDB model
- Biomechanical metrics calculation
- Coaching feedback generation
- CORS enabled for Next.js frontend

---

## 🌐 Deploying to Vercel + Backend Services

### Frontend Deployment to Vercel

#### Method 1: Vercel CLI (Quick Deploy)

**Step 1: Install Vercel CLI**
```bash
npm install -g vercel
```

**Step 2: Deploy from Command Line**
```bash
# Navigate to project root
cd aneesh-golf-portfolio

# Run Vercel deployment
vercel

# You'll be prompted:
# ✓ Log in / Create account
# ✓ Link to existing project or create new
# ✓ Confirm project settings (will auto-detect Next.js)
# ✓ Build settings will be pre-configured
```

**Step 3: Configure Environment Variables**
```bash
# During deployment, set:
# RESEND_API_KEY: Your API key from https://resend.com
# CONTACT_EMAIL: Your email address
# NEXT_PUBLIC_SITE_URL: Your domain (e.g., https://yourdomain.com)
# NEXT_PUBLIC_API_URL: Your backend API URL (e.g., https://backend-api.railway.app)
```

**Step 4: Deployment Complete**
- Your site is now live at: `yourname.vercel.app`
- You can visit your Vercel dashboard: `https://vercel.com/dashboard`

---

#### Method 2: GitHub + Vercel (Recommended for Ongoing Development)

**Step 1: Push Code to GitHub**
```bash
# Initialize Git if not already done
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: Golf Swing AI portfolio with FastAPI backend"

# Create GitHub repository at https://github.com/new
# Then push:
git remote add origin https://github.com/yourusername/aneesh-golf-portfolio.git
git branch -M main
git push -u origin main
```

**Step 2: Connect GitHub to Vercel**
```bash
# Go to: https://vercel.com/new
# 1. Click "Import Project"
# 2. Click "Import Git Repository"
# 3. Paste your GitHub repo URL
# 4. Click "Continue"
```

**Step 3: Configure Vercel Project Settings**
```
Project Name: aneesh-golf-portfolio
Framework Preset: Next.js
Root Directory: ./ (default)
Build Command: npm run build (default)
Output Directory: .next (default)
Install Command: npm ci (default)
```

**Step 4: Add Environment Variables**
```
In Vercel Dashboard:
1. Go to Settings → Environment Variables
2. Add variables:
   - RESEND_API_KEY = <your key from resend.com>
   - CONTACT_EMAIL = <your email>
   - NEXT_PUBLIC_SITE_URL = <your domain>
   - NEXT_PUBLIC_API_URL = <backend URL>
3. Click "Save"
```

**Step 5: Deploy**
```
- Click "Deploy" button
- Wait for build to complete (~1-2 minutes)
- Automatic deployments: Any push to `main` will trigger auto-deploy
```

---

### Backend Deployment (FastAPI)

#### Option A: Railway (Recommended)

**Step 1: Create Railway Account**
```
1. Go to https://railway.app
2. Sign up with GitHub
3. Grant Railway access to your GitHub account
```

**Step 2: Deploy Project**
```
1. Click "New Project" in Railway dashboard
2. Select "Deploy from GitHub repo"
3. Authorize Railway to access your GitHub
4. Select your `aneesh-golf-portfolio` repository
5. Railway will auto-detect Python and requirements.txt
```

**Step 3: Configure Build & Start Commands**
```
In Railway Project Settings:
- Build Command: Leave empty (auto-detected)
- Start Command: uvicorn main:app --host 0.0.0.0 --port $PORT
- Working Directory: backend/
```

**Step 4: Add Environment Variables (if needed)**
```
In Railway Dashboard → Variables:
(Most likely won't need any for basic deployment)
```

**Step 5: Set Domain**
```
1. Go to Settings in Railway project
2. Add custom domain or use Railway's auto-generated domain
3. Copy the API URL for frontend configuration
```

---

#### Option B: Render

**Step 1: Create Render Account**
```
1. Go to https://render.com
2. Sign up with GitHub
3. Grant Render access to your repository
```

**Step 2: Create Web Service**
```
1. Click "New" → "Web Service"
2. Select your GitHub repository
3. Click "Connect"
```

**Step 3: Configure Service**
```
Service settings:
- Name: aneesh-golf-api
- Environment: Python 3.11
- Region: Choose closest to users
- Build Command: pip install -r requirements.txt
- Start Command: cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT
```

**Step 4: Deploy**
```
1. Click "Create Web Service"
2. Render will build and deploy (3-5 minutes)
3. Get your API URL from service dashboard
```

---

### Connect Frontend to Backend

**Step 1: Get Backend URL**
```
From Railway or Render dashboard:
- Copy the service URL (e.g., https://aneesh-backend.railway.app)
- This is your NEXT_PUBLIC_API_URL
```

**Step 2: Update Vercel Environment Variables**
```
1. Go to Vercel dashboard → Your project → Settings
2. Environment Variables
3. Add: NEXT_PUBLIC_API_URL = https://your-backend-url.railway.app
4. Re-deploy: Click "Deployments" → Select latest → Click "Redeploy"
```

**Step 3: Test Integration**
```
1. Visit your Vercel domain: https://yourname.vercel.app
2. Go to "Try App" page
3. Try uploading a video
4. Check browser console for API call success
5. Backend API docs: https://your-backend-url.railway.app/docs
```

---

### Setting Up Custom Domain

**Step 1: Purchase Domain**
```
- GoDaddy, Namecheap, Google Domains, etc.
- Get your domain name, e.g., aneeshdwarsala.com
```

**Step 2: Connect Domain to Vercel**
```
In Vercel Dashboard:
1. Go to Settings → Domains
2. Click "Add Domain"
3. Enter your domain name (e.g., aneeshdwarsala.com)
4. Vercel provides DNS records to add
```

**Step 3: Update DNS Records at Registrar**
```
Log into your domain registrar and add these records:

For root domain (@):
Type: A
Value: 76.76.21.21

For www subdomain:
Type: CNAME
Value: cname.vercel-dns.com

Save and wait 24-48 hours for DNS propagation
```

**Step 4: Verify Domain**
```
In Vercel Dashboard:
1. Refresh the Domains page
2. Click "Verify" when domain shows pending
3. It should turn blue (verified) within minutes
```

**Step 5: Update Environment Variable**
```
In Vercel Environment Variables:
- NEXT_PUBLIC_SITE_URL = https://yourdomain.com
- Redeploy to apply changes
```

---

### Monitoring Deployments

**Vercel Dashboard:**
```
- Deployments: View all deployment history
- Analytics: Monitor performance
- Logs: Check build and runtime logs
- Settings: Manage environment variables
```

**Railway Dashboard:**
```
- Deployments: View backend deployment history
- Logs: Real-time application logs
- Metrics: CPU, memory, network usage
- Terminal: SSH into running container (if needed)
```

**Health Checks:**
```
Frontend: https://yourname.vercel.app → Should load homepage
Backend API: https://backend-url.railway.app/health → Should return JSON
API Docs: https://backend-url.railway.app/docs → Interactive API documentation
```

---

### Troubleshooting Deployment

**Frontend won't start:**
```
1. Check Vercel build logs
2. Verify environment variables are set
3. Make sure NEXT_PUBLIC_API_URL is correct
4. Check: npm run build works locally before deploying
```

**Backend won't start:**
```
1. Check Railway/Render logs
2. Verify all Python dependencies in requirements.txt
3. Check start command includes: --host 0.0.0.0 --port $PORT
4. Verify backend/main.py doesn't have hardcoded localhost
```

**Frontend can't reach backend:**
```
1. Check NEXT_PUBLIC_API_URL in Vercel environment variables
2. Verify backend CORS settings allow frontend domain
3. Test API directly: curl https://backend-url.railway.app/health
4. Check browser console for CORS errors
```

**Models not loading on backend:**
```
1. Ensure weights are in backend/models/ directory
2. Check file permissions on Railway/Render
3. Verify model paths are relative (not absolute)
4. Check logs for permission denied errors
```

---

## ✏️ Personalizing the Site

| What to update | Where |
|---|---|
| Name, bio, social links | `app/page.tsx`, `components/ui/Footer.tsx` |
| Project details | `app/project/page.tsx` |
| Streamlit app URL | `app/try-app/page.tsx` — replace `STREAMLIT_URL` constant |
| Coaching prices | `app/book/page.tsx` — `services` array |
| Email/GitHub/LinkedIn URLs | `components/ui/Footer.tsx`, `app/contact/page.tsx` |
| Colors/fonts | `tailwind.config.js`, `app/globals.css` |
| Profile photo | Add image to `public/` and update `app/page.tsx` |

---

## 📦 Build for Production

```bash
npm run build    # Compiles and optimizes
npm run start    # Runs production build locally (test before deploying)
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Styling | Tailwind CSS |
| Forms | react-hook-form |
| Icons | lucide-react |
| Fonts | Playfair Display + DM Sans (Google Fonts) |
| Hosting | Vercel (free tier) |
| Email | Resend (free tier) |

---

## 📄 License

Built for Aneesh Dwarsala. All rights reserved.
