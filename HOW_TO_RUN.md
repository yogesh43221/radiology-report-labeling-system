# How to Run the Radiology Report App

## Quick Start Guide

### Your Existing User Credentials
- **Username:** `yj43221`
- **Email:** `yj43221@gmail.com`
- **Password:** (the password you set when you created this user)

---

## Step 1: Start the Backend Server

Open a terminal/PowerShell in the project root directory and run:

```powershell
python -m uvicorn backend.main:app --reload --port 8000
```

You should see output like:
```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
```

**Keep this terminal window open!** The backend must be running for the app to work.

---

## Step 2: Start the Frontend (in a NEW terminal)

Open a **NEW** terminal/PowerShell window in the same project directory and run:

```powershell
npm run dev
```

You should see:
```
VITE v6.3.5  ready in XXX ms
➜  Local:   http://localhost:5173/
```

---

## Step 3: Access the Application

Open your browser and go to: **http://localhost:5173/**

---

## Troubleshooting

### Problem: "Cannot login" or "Network Error"

**Solution:** Make sure BOTH servers are running:
1. Backend on port 8000 (check terminal 1)
2. Frontend on port 5173 (check terminal 2)

### Problem: "Incorrect username or password"

**Solutions:**
1. Make sure you're using the correct username: `yj43221`
2. Try the "Forgot Password" feature to reset your password
3. Or create a new user account using the "Sign Up" option

### Problem: Backend won't start - "Python not found"

**Solution:** Make sure Python 3.11 is installed and in your PATH:
```powershell
python --version
```

### Problem: "Module not found" errors

**Solution:** Install backend dependencies:
```powershell
python -m pip install -r backend\requirements.txt
```

### Problem: Frontend won't start

**Solution:** Install frontend dependencies:
```powershell
npm install
```

---

## What This App Does

### 1. **Labeling Page**
- Code medical radiology reports with CPT, ICD, and HCPCS codes
- Select text from reports and add codes
- Edit and delete codes

### 2. **Validation Page**
- Rank different AI-generated summaries of reports
- Rank answers to medical coding questions
- Generate PDF reports of your rankings

### 3. **User Management**
- Login/Logout
- Sign up for new accounts
- Password reset via email

---

## Database Location

Your database is stored at:
```
backend/sql_app.db
```

**Don't delete this file** - it contains all your users, reports, and codes!

---

## API Documentation

When the backend is running, you can view the API docs at:
- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc
