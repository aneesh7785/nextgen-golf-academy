# Vercel Deployment Guide

This file contains a detailed step-by-step process to deploy the frontend project to Vercel and connect it with the backend service.

## 1. Prerequisites

Before deploying, make sure you have:

- A GitHub account
- A Vercel account
- Node.js 18+ installed
- The project pushed to a GitHub repository
- Backend deployed separately (e.g., Railway, Render, or another cloud service)

## 2. Prepare the Project

### 2.1 Verify project root

Your project should have the following structure:

```
aneesh-golf-portfolio-final/
├── app/
├── backend/
├── components/
├── public/
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── README.md
└── FULLSTACK_SETUP.md
```

### 2.2 Confirm Node and npm

Run:

```bash
node --version
npm --version
```

You should see Node 18+ and a valid npm version.

### 2.3 Install frontend dependencies

From the project root:

```bash
npm install
```

## 3. Push Code to GitHub

If this project is not yet on GitHub, follow these steps.

### 3.1 Initialize Git

```bash
git init
git add .
git commit -m "Initial commit: Aneesh Golf Portfolio with FastAPI backend integration"
```

### 3.2 Add remote repository

Create a new repository on GitHub, then run:

```bash
git remote add origin https://github.com/yourusername/aneesh-golf-portfolio-final.git
git branch -M main
git push -u origin main
```

## 4. Deploy Frontend to Vercel

### 4.1 Connect Vercel to GitHub

1. Open https://vercel.com
2. Sign in with GitHub
3. Authorize Vercel to access your repositories
4. Click "New Project"
5. Select the repository for this project

### 4.2 Configure project settings

Vercel usually auto-detects Next.js, but confirm the following settings:

- Framework Preset: `Next.js`
- Root Directory: `/` (project root)
- Install Command: `npm install`
- Build Command: `npm run build`
- Output Directory: `.next`

### 4.3 Set environment variables

Add the environment variables required by your frontend:

| Name | Value | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://your-vercel-site.vercel.app` | Optional, used for site links |
| `NEXT_PUBLIC_API_URL` | `https://your-backend-host.com` | URL of deployed backend API |

If you use any email or contact integration values, add those as well:

| Name | Value | Notes |
|---|---|---|
| `RESEND_API_KEY` | `your_resend_api_key` | Optional if email integration is enabled |
| `CONTACT_EMAIL` | `your@email.com` | Optional if contact form posts to backend |

### 4.4 Deploy

Click the `Deploy` button. Vercel will run the install and build steps automatically.

### 4.5 Confirm deployment

When deployment finishes, Vercel provides a URL such as:

```
https://aneesh-golf-portfolio-final.vercel.app
```

Open it in your browser to confirm the site loads.

## 5. Connect Frontend to Backend

The frontend must call your backend API using the environment variable `NEXT_PUBLIC_API_URL`.

### 5.1 Backend deployment reminder

Deploy the backend separately using one of these options:

- Railway
- Render
- Heroku
- Digital Ocean App Platform

Your backend should expose endpoints such as:

- `https://your-backend-url/health`
- `https://your-backend-url/api/analyze`
- `https://your-backend-url/api/analysis/{video_id}`

### 5.2 Update Vercel environment variable

In Vercel:

1. Open your project settings
2. Navigate to Environment Variables
3. Add or update:

```
NEXT_PUBLIC_API_URL=https://your-backend-url
```

4. Save and redeploy the frontend

### 5.3 Verify API connectivity

After deployment, open the frontend and perform these checks:

- Visit the `Try App` page
- See if the upload form appears
- Upload a test file and confirm the request goes to the backend
- If the backend is not reachable, inspect browser console/network logs for errors

## 6. Vercel Deployment Using CLI

If you prefer CLI deployment, use these commands from project root.

### 6.1 Install Vercel CLI

```bash
npm install -g vercel
```

### 6.2 Deploy

```bash
vercel
```

Follow the prompts:
- Select existing Vercel account
- Choose your project or create a new one
- Confirm settings
- Add environment variables when prompted or later in dashboard

### 6.3 Redeploy after environment updates

If you change environment variables or update code, redeploy with:

```bash
vercel --prod
```

## 7. Custom Domain Setup

If you want a custom domain, do this in Vercel:

1. Go to project dashboard → Domains
2. Click `Add` and enter your domain name
3. Vercel shows DNS records to add to your registrar
4. Add the records in your domain DNS settings
5. Wait for verification

Common DNS records:

- Type: `A`, Name: `@`, Value: `76.76.21.21`
- Type: `CNAME`, Name: `www`, Value: `cname.vercel-dns.com`

## 8. Troubleshooting

### 8.1 Build fails on Vercel

Check the Vercel build logs for errors. Common fixes:

- Ensure `package.json` has `build` script: `next build`
- Ensure Node version is supported
- Ensure `npm install` succeeds locally

### 8.2 Backend API not reachable

- Confirm `NEXT_PUBLIC_API_URL` is correct
- Confirm backend service is deployed and accessible
- Confirm CORS configuration allows the Vercel URL

### 8.3 Environment variable changes not taking effect

- Redeploy the project after changing variables
- Ensure variables are set under the correct environment: `Production`, `Preview`, or `Development`

## 9. Recommended Vercel Settings

- `Framework Preset`: Next.js
- `Root Directory`: `/`
- `Install Command`: `npm install`
- `Build Command`: `npm run build`
- `Output Directory`: `.next`

## 10. Production Verification

After deployment, verify:

- Frontend loads correctly
- `Try App` page opens
- Backend API health endpoint returns OK
- Upload flow sends requests to backend
- `http://your-vercel-url/` is the live site

---

## 11. Notes

- Vercel only hosts the frontend. The backend must be deployed separately.
- `NEXT_PUBLIC_API_URL` allows the frontend to call the backend.
- If you want a single deployment UX, use Vercel for frontend and another service for backend.
