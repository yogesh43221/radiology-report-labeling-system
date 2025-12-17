# Complete Project Explanation: Radiology Report App

## 🎯 Project Purpose

This is a **medical coding validation and labeling system** for radiology reports. It helps healthcare professionals:
1. **Label** medical reports with standardized codes (CPT, ICD, HCPCS)
2. **Validate** AI-generated summaries and coding suggestions by ranking them

---

## 🏗️ Architecture Overview

### **Tech Stack**

**Frontend:**
- React 18 (UI framework)
- Vite (build tool - faster than Create React App)
- Tailwind CSS (styling)
- React Router (navigation)
- React-to-print, pdfmake, @react-pdf/renderer (PDF generation)

**Backend:**
- FastAPI (Python web framework)
- SQLAlchemy (database ORM)
- SQLite (database)
- JWT (authentication)
- FastAPI-Mail (email for password reset)

---

## 📁 Project Structure

```
radiology-report-app/
├── backend/                    # Python FastAPI backend
│   ├── main.py                # API endpoints
│   ├── models.py              # Database models & schemas
│   ├── database.py            # Database connection & CRUD
│   ├── auth_utils.py          # Authentication logic
│   ├── .env                   # Configuration (secrets)
│   ├── requirements.txt       # Python dependencies
│   └── sql_app.db            # SQLite database file
│
├── src/                       # React frontend
│   ├── components/           # Reusable UI components
│   │   ├── AuthSection.jsx   # Login/Signup forms
│   │   ├── Header.jsx        # Top navigation
│   │   ├── Sidebar.jsx       # Side navigation
│   │   ├── CodeTable.jsx     # Table for CPT/ICD/HCPCS codes
│   │   ├── ReportTextSection.jsx  # Display report text
│   │   └── ProtectedRoute.jsx     # Auth guard
│   │
│   ├── contexts/
│   │   └── AuthContext.jsx   # Global auth state
│   │
│   ├── pages/                # Main application pages
│   │   ├── LoginPage.jsx     # Login/Signup page
│   │   ├── LabelingPage.jsx  # Code medical reports
│   │   ├── ValidationPage.jsx # Rank summaries/questions
│   │   ├── ForgotPasswordPage.jsx
│   │   └── ResetPasswordPage.jsx
│   │
│   ├── App.jsx               # Main app component
│   └── main.jsx              # Entry point
│
├── package.json              # Frontend dependencies
└── vite.config.js           # Vite configuration
```

---

## 🔐 Authentication System

### How It Works:

1. **User Registration** (`POST /users/`)
   - User provides: username, email, password, full name
   - Backend hashes password with bcrypt
   - Stores in `users` table

2. **Login** (`POST /token`)
   - User sends username + password
   - Backend verifies password hash
   - Returns JWT token (expires in 30 minutes)
   - Frontend stores token in localStorage

3. **Protected Routes**
   - Frontend sends token in `Authorization: Bearer <token>` header
   - Backend validates token on each request
   - If invalid/expired → 401 Unauthorized

4. **Password Reset**
   - User requests reset → backend generates token
   - Email sent with reset link
   - User clicks link → enters new password
   - Token validated → password updated

---

## 💾 Database Schema

### **Tables:**

#### 1. **users**
```sql
- id (primary key)
- username (unique)
- email (unique)
- full_name
- hashed_password
- is_active
- reset_password_token
- reset_password_token_expires
```

#### 2. **reports**
```sql
- id (primary key)
- title
- examination_text
- indications_text
- technique_text
- findings_text
- impression_text
- created_at
- updated_at
```

#### 3. **labeled_codes**
```sql
- id (primary key)
- report_id (foreign key → reports)
- user_id (foreign key → users)
- code_type (CPT/ICD/HCPCS)
- code_value (e.g., "99213")
- description
- modifier
- score
- labeled_at
- updated_at
```

#### 4. **validation_summary_ranks**
```sql
- id (primary key)
- report_id (foreign key → reports)
- user_id (foreign key → users)
- summary_identifier (e.g., "summary1")
- rank_value (1, 2, or 3)
- ranked_at
```

#### 5. **validation_question_ranks**
```sql
- id (primary key)
- report_id (foreign key → reports)
- user_id (foreign key → users)
- question_identifier (e.g., "q1")
- answer_identifier (e.g., "q1a1")
- rank_value (1, 2, or 3)
- ranked_at
```

---

## 📄 Main Features Explained

### **1. Labeling Page** (`/labeling`)

**Purpose:** Add medical billing codes to radiology reports

**Workflow:**
1. Select a report from dropdown
2. Report text displays on left side
3. Three code tables on right: CPT, ICD, HCPCS
4. **Add codes:**
   - Click "+" button on table
   - Select text from report → auto-fills description
   - Enter code value, modifier, score
   - Click Save
5. **Edit/Delete:** Click icons on each row
6. **Search:** Filter codes across all tables

**API Calls:**
- `GET /reports/{id}` - Fetch report
- `GET /reports/{id}/labeled_codes/` - Fetch existing codes
- `POST /reports/{id}/labeled_codes/` - Create new code
- `PUT /labeled_codes/{id}` - Update code
- `DELETE /labeled_codes/{id}` - Delete code

**Key Components:**
- `ReportTextSection.jsx` - Displays report, handles text selection
- `CodeTable.jsx` - Editable table with inline editing
- `Header.jsx` - Search bar

---

### **2. Validation Page** (`/validation`)

**Purpose:** Rank AI-generated summaries and coding question answers

**Three Sub-sections:**

#### **A. Notes Summary**
- Shows 3 AI-generated summaries of a report
- User ranks them 1, 2, 3 (best to worst)
- Full report displayed side-by-side for reference
- Click "Save Summary Ranks" → stores in database

**API:** `POST /reports/{id}/summary_ranks/`

#### **B. Codes Ranking - All Questions**
- Shows coding questions with 3 possible answers each
- User ranks answers 1, 2, 3 for each question
- Each question has "Save Rank" button
- Saves all question ranks together

**API:** `POST /reports/{id}/question_ranks/`

#### **C. Codes Ranking - Ranked Questions**
- Shows only questions user has already ranked
- Can re-rank and update
- **PDF Generation:**
  - HTML Print (react-to-print)
  - Native PDF (@react-pdf/renderer)
  - pdfMake PDF
  - Preview or Download

**Key Logic:**
- Ranks must be unique (can't give two answers same rank)
- Auto-assigns remaining ranks if user doesn't rank all
- "isRanked" flag tracks completion status

---

## 🔄 Data Flow Example: Login

```
1. User enters username/password in LoginPage.jsx
   ↓
2. Calls login() from AuthContext
   ↓
3. POST request to http://127.0.0.1:8000/token
   ↓
4. Backend (main.py):
   - Calls authenticate_user()
   - Queries database for user
   - Verifies password hash
   - Generates JWT token
   ↓
5. Returns: { access_token: "eyJ...", token_type: "bearer" }
   ↓
6. Frontend:
   - Stores token in localStorage
   - Fetches user details: GET /users/me/
   - Updates AuthContext state
   - Redirects to /dashboard
```

---

## 🔄 Data Flow Example: Adding a Code

```
1. User clicks "+" on CPT table in LabelingPage
   ↓
2. CodeTable.jsx adds empty row with isNew=true
   ↓
3. User selects text from report
   ↓
4. ReportTextSection calls onTextSelect()
   ↓
5. LabelingPage updates lastSelectedReportText
   ↓
6. CodeTable auto-fills description field
   ↓
7. User enters code value, clicks Save
   ↓
8. CodeTable calls onSaveRow()
   ↓
9. LabelingPage sends POST /reports/{id}/labeled_codes/
   Body: { code_type: "CPT", code_value: "99213", ... }
   ↓
10. Backend (main.py):
    - Validates user is authenticated
    - Calls create_labeled_code_db()
    - Inserts into database
    - Returns created code with ID
    ↓
11. Frontend re-fetches all codes
    ↓
12. Table updates with new row (no longer editable)
```

---

## 🎨 UI/UX Features

### **Responsive Design**
- Tailwind CSS utility classes
- Mobile-friendly layouts
- Sidebar collapses on small screens

### **State Management**
- AuthContext: Global auth state (user, token)
- Local state: Page-specific data (reports, codes, ranks)
- localStorage: Persists auth token across sessions

### **Error Handling**
- API errors displayed in red banners
- Loading states (spinners, disabled buttons)
- Form validation

### **PDF Generation (3 Methods)**
1. **react-to-print:** Renders React component → browser print dialog
2. **@react-pdf/renderer:** Creates native PDF in browser
3. **pdfmake:** JavaScript PDF library with custom styling

---

## 🔧 Configuration Files

### **backend/.env**
```
SECRET_KEY - JWT signing key
MAIL_USERNAME - Email for password reset
MAIL_PASSWORD - Email app password
MAIL_SERVER - SMTP server (smtp.gmail.com)
```

### **vite.config.js**
```javascript
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 }
})
```

### **tailwind.config.js**
- Defines color schemes, spacing, fonts
- Customizes Tailwind defaults

---

## 🚀 How It All Connects

1. **User opens browser** → http://localhost:5173
2. **Vite serves** React app
3. **React Router** determines which page to show
4. **AuthContext** checks if user is logged in
5. **If not logged in** → LoginPage
6. **If logged in** → Dashboard with Sidebar
7. **User navigates** to Labeling or Validation
8. **Page loads** → Fetches data from backend API
9. **Backend queries** SQLite database
10. **Returns JSON** → Frontend displays in UI
11. **User makes changes** → POST/PUT/DELETE requests
12. **Database updated** → UI refreshes

---

## 🐛 Common Issues & Why

**"401 Unauthorized"**
- Token expired (30 min limit)
- Wrong password
- User not in database

**"Network Error"**
- Backend not running
- Wrong port (should be 8000)
- CORS issue (already configured)

**"Module not found"**
- Missing dependencies
- Run: `pip install -r backend/requirements.txt`
- Or: `npm install`

---

## 💡 Key Design Decisions

**Why SQLite?**
- Simple, no separate database server
- Good for development/small deployments
- File-based (backend/sql_app.db)

**Why JWT?**
- Stateless authentication
- No server-side session storage
- Easy to scale

**Why FastAPI?**
- Fast, modern Python framework
- Auto-generates API docs (/docs)
- Async support for better performance

**Why Vite?**
- Much faster than Create React App
- Hot Module Replacement (instant updates)
- Optimized production builds

---

## 🚀 How to Run

### Step 1: Start Backend
```powershell
.\start_backend.bat
```
Or:
```powershell
python -m uvicorn backend.main:app --reload --port 8000
```

### Step 2: Start Frontend (new terminal)
```powershell
npm run dev
```

### Step 3: Open Browser
http://localhost:5173/

---

## 📚 API Documentation

When backend is running, visit:
- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc

---

## 🗄️ Database Location

```
backend/sql_app.db
```

**Don't delete this file** - it contains all your data!

---

This is a complete medical coding workflow system with authentication, CRUD operations, ranking/validation features, and PDF reporting capabilities!
