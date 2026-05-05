# Full-Stack Development Setup Guide

This guide explains how to run the entire Golf Swing AI application (frontend + backend) together with a single command.

---

## 📋 Overview

The project uses **concurrently** to run both services simultaneously:

- **Frontend**: Next.js development server on `http://localhost:3000`
- **Backend**: FastAPI server on `http://localhost:8000`

Both start together with one command: `npm run dev`

---

## 🚀 Quick Start (5 minutes)

### Step 1: Install Prerequisites

**Windows:**
```bash
# Install Node.js 18+ from https://nodejs.org
# Install Python 3.8+ from https://python.org

# Verify installations
node --version    # Should be v18+
npm --version     # Should be 9+
python --version  # Should be 3.8+
```

**macOS:**
```bash
# Using Homebrew (install from https://brew.sh if needed)
brew install node python

# Verify
node --version
npm --version
python --version
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install nodejs npm python3 python3-pip

# Verify
node --version
npm --version
python3 --version
```

---

### Step 2: Install Frontend Dependencies

```bash
# Navigate to project root
cd aneesh-golf-portfolio-final

# Install npm packages
npm install

# This also installs 'concurrently' which manages both services
```

---

### Step 3: Install Backend Dependencies

```bash
# From project root, install Python dependencies
npm run backend:install

# Or manually:
cd backend
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install packages
pip install -r requirements.txt
```

---

### Step 4: Start Full-Stack Application

```bash
# From project root, start both services
npm run dev

# You should see output like:
# > aneesh-golf-portfolio@1.0.0 dev
# > concurrently "npm run backend:dev" "next dev"
#
# [0] 
# [0] INFO:     Uvicorn running on http://0.0.0.0:8000
# [0] INFO:     Application startup complete.
# [1] - Local:        http://localhost:3000
# [1] - Zones:        Use this QR code with your app
```

---

### Step 5: Access the Application

- **Frontend**: Open browser and visit `http://localhost:3000`
- **Backend API Docs**: Visit `http://localhost:8000/docs`
- **Health Check**: Visit `http://localhost:8000/health`

---

## 📝 Available Commands

### Full-Stack Development
```bash
npm run dev
# Starts both backend (port 8000) and frontend (port 3000)
# Exit with: Ctrl+C (stops both services)
```

### Frontend Only
```bash
npm run dev:frontend-only
# Starts only Next.js on port 3000
# Useful if backend is already running on another terminal
```

### Backend Only
```bash
npm run dev:backend-only
# Starts only FastAPI on port 8000
# Useful if frontend is already running on another terminal
```

### Backend Installation
```bash
npm run backend:install
# Installs Python dependencies in backend/venv/
```

### Production Build
```bash
npm run build
# Builds Next.js for production
```

---

## 🔧 Troubleshooting

### Problem: Port Already in Use

**Error:**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution:**
```bash
# Find process using port 3000
# Windows
netstat -ano | findstr :3000

# Kill the process (Windows)
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :3000
kill -9 <PID>

# Then try again
npm run dev
```

---

### Problem: Python Virtual Environment Issues

**Error:**
```
ModuleNotFoundError: No module named 'fastapi'
```

**Solution:**
```bash
# Ensure you've activated the virtual environment

# Windows
cd backend
venv\Scripts\activate

# macOS/Linux
cd backend
source venv/bin/activate

# Then install
pip install -r requirements.txt

# Verify activation (you should see (venv) prefix in terminal)
```

---

### Problem: Backend Not Starting

**Error:**
```
uvicorn: command not found
or
No module named 'uvicorn'
```

**Solution:**
```bash
# Make sure you're in the project root, then run:
npm run backend:install

# Verify installation
python -m pip list | grep uvicorn

# Try again
npm run dev
```

---

### Problem: Frontend Can't Connect to Backend

**Error in browser console:**
```
Failed to fetch from http://localhost:8000/api/analyze
CORS error
```

**Solution:**
1. Check backend is running (should see Uvicorn output)
2. Verify backend URL in try-app/page.tsx:
```typescript
const response = await fetch('http://localhost:8000/api/analyze', {
```
3. Ensure both localhost:3000 and localhost:8000 are accessible
4. Check CORS settings in backend/main.py

---

### Problem: Node Modules Missing

**Error:**
```
Error: Cannot find module 'next'
```

**Solution:**
```bash
# From project root
npm install

# Or clean reinstall
rm -rf node_modules
npm install
```

---

## 📂 File Structure During Development

```
aneesh-golf-portfolio-final/
├── app/                           # Next.js app (frontend)
├── backend/                       # FastAPI app (backend)
│   ├── venv/                      # Python virtual environment (auto-created)
│   ├── main.py                    # FastAPI application
│   ├── core/                      # ML modules
│   ├── golfdb/                    # Swing detection
│   ├── models/                    # ML models
│   ├── data/
│   │   ├── uploads/              # Uploaded videos
│   │   ├── processed/            # Processed videos
│   │   └── reports/              # Analysis reports
│   └── requirements.txt
├── node_modules/                  # npm packages (auto-created)
├── package.json
└── ...
```

---

## 🔄 Development Workflow

### Typical Development Session

```bash
# 1. Open terminal at project root
cd aneesh-golf-portfolio-final

# 2. Start everything with one command
npm run dev

# 3. Open browser to http://localhost:3000

# 4. Edit code (both frontend and backend)
# - Frontend changes: auto-refresh in browser (Next.js hot reload)
# - Backend changes: auto-reload (includes --reload flag)

# 5. Test at http://localhost:3000
# - Try uploading a video to test end-to-end

# 6. When done, stop with Ctrl+C
```

### Making Changes

**Frontend Changes** (JavaScript/TypeScript):
```
app/try-app/page.tsx → Auto-reloads in browser
app/page.tsx → Auto-reloads in browser
Edit and refresh browser
```

**Backend Changes** (Python):
```
backend/main.py → Auto-reloads uvicorn server
backend/core/*.py → Auto-reloads
Stop with Ctrl+C and restart if needed
```

---

## 🔍 Monitoring Both Services

When running `npm run dev`, you'll see output labeled `[0]` and `[1]`:

```
[0] - Backend (FastAPI/Uvicorn)
[1] - Frontend (Next.js)
```

### Backend Output Example:
```
[0] INFO:     Uvicorn running on http://0.0.0.0:8000
[0] INFO:     Application startup complete.
[0] INFO:     Loading GolfDB ML model...
```

### Frontend Output Example:
```
[1] - Local:        http://localhost:3000
[1] - Zones:        Use this QR code with your app
[1] ● ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

---

## 🌐 Testing API During Development

### Using cURL

```bash
# Health check
curl http://localhost:8000/health

# API documentation
# Visit: http://localhost:8000/docs (interactive Swagger UI)
# Visit: http://localhost:8000/redoc (ReDoc alternative)
```

### Using Browser DevTools

1. Open DevTools (F12)
2. Go to Network tab
3. Upload video from `http://localhost:3000/try-app`
4. Watch network requests to backend

---

## 🚢 Stopping the Application

```bash
# Both services stop together
Ctrl + C

# You should see:
# [0] - Backend stops
# [1] - Frontend stops
# npm: Stopped
```

---

## 📊 Performance Tips

### For Better Development Experience:

1. **Close unnecessary browser tabs** - Reduces frontend build time
2. **Use wired connection** - More stable than WiFi
3. **Run on fast disk** - SSDs are much faster than HDDs
4. **Monitor system resources** - Backend ML inference is CPU-intensive

### Check System Resources:

**Windows (Task Manager):**
- Press Ctrl+Shift+Esc
- Watch CPU and Memory usage

**macOS (Activity Monitor):**
- Press Cmd+Space, type "Activity Monitor"
- Watch CPU and Memory

**Linux (top/htop):**
```bash
htop  # Interactive view
# or
top   # Built-in
```

---

## 🔧 Advanced: Running Services Separately

If you prefer to run backend and frontend in separate terminals:

**Terminal 1 (Backend):**
```bash
npm run dev:backend-only
# Backend runs on http://localhost:8000
```

**Terminal 2 (Frontend):**
```bash
npm run dev:frontend-only
# Frontend runs on http://localhost:3000
```

---

## 📦 Concurrently Configuration

The `npm run dev` command uses **concurrently** package with configuration:

```json
{
  "scripts": {
    "dev": "concurrently \"npm run backend:dev\" \"next dev\"",
    "dev:frontend-only": "next dev",
    "dev:backend-only": "cd backend && uvicorn main:app --reload --host 0.0.0.0 --port 8000"
  }
}
```

**Concurrently Features:**
- Runs both services simultaneously
- Prefixes output with `[0]` and `[1]` for clarity
- Stops both on Ctrl+C
- Auto-kills processes on exit

---

## ✅ Verification Checklist

After running `npm run dev`, verify everything works:

- [ ] Backend starts without errors (should see "Application startup complete")
- [ ] Frontend starts without errors (should see "ready")
- [ ] Can open http://localhost:3000 in browser
- [ ] Can open http://localhost:8000/docs in browser
- [ ] Can see API documentation in Swagger UI
- [ ] Network tab shows successful requests between frontend and backend

---

## 🎯 Next Steps

Once you have the full-stack running locally:

1. **Test the app** - Upload a sample golf swing video
2. **Verify API** - Check responses in network tab
3. **Test on macOS** - If developing on windows, ensure cross-platform compatibility
4. **Test on Linux** - Verify both OS compatibility
5. **Prepare for deployment** - Follow README.md deployment section

---

## 📞 Quick Reference

| Task | Command |
|------|---------|
| Start full-stack | `npm run dev` |
| Start backend only | `npm run dev:backend-only` |
| Start frontend only | `npm run dev:frontend-only` |
| Install backend packages | `npm run backend:install` |
| View API docs | Visit http://localhost:8000/docs |
| Access frontend | Visit http://localhost:3000 |
| Stop services | Ctrl+C |
| Check health | curl http://localhost:8000/health |

---

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [FastAPI Documentation](https://fastapi.tiangolo.com)
- [Concurrently Package](https://github.com/open-cli-tools/concurrently)
- [Uvicorn Documentation](https://www.uvicorn.org)

---

**Happy coding! 🚀**
