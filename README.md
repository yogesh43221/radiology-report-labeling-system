# Radiology Report Labeling & Validation System

A full-stack web application for medical coding professionals to label radiology reports with standardized codes (CPT, ICD, HCPCS) and validate AI-generated summaries and coding suggestions.

## 🚀 Features

- **User Authentication**: Secure JWT-based authentication with password reset functionality
- **Report Labeling**: Add, edit, and delete medical billing codes (CPT, ICD, HCPCS) for radiology reports
- **Validation System**: Rank AI-generated summaries and coding question answers
- **PDF Generation**: Export ranked reports in multiple PDF formats
- **Responsive Design**: Mobile-friendly interface built with Tailwind CSS

## 🛠️ Tech Stack

### Frontend
- React 18
- Vite
- Tailwind CSS
- React Router
- PDF libraries (react-to-print, pdfmake, @react-pdf/renderer)

### Backend
- FastAPI (Python)
- SQLAlchemy ORM
- SQLite Database
- JWT Authentication
- FastAPI-Mail

## 📋 Prerequisites

- Node.js (v14 or higher)
- Python 3.11+
- npm or yarn

## 🔧 Installation

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/radiology-report-app.git
cd radiology-report-app
```

### 2. Backend Setup

```bash
# Install Python dependencies
pip install -r backend/requirements.txt

# Create .env file from example
cp backend/.env.example backend/.env

# Edit backend/.env and add your configuration
```

### 3. Frontend Setup

```bash
# Install Node dependencies
npm install
```

## 🚀 Running the Application

### Start Backend Server
```bash
# Option 1: Using the batch file (Windows)
.\start_backend.bat

# Option 2: Direct command
python -m uvicorn backend.main:app --reload --port 8000
```

Backend will run on: http://127.0.0.1:8000

### Start Frontend Development Server
```bash
npm run dev
```

Frontend will run on: http://localhost:5173

## 📚 API Documentation

Once the backend is running, access the interactive API documentation:
- **Swagger UI**: http://127.0.0.1:8000/docs
- **ReDoc**: http://127.0.0.1:8000/redoc

## 🗄️ Database

The application uses SQLite for data storage. The database file (`sql_app.db`) is automatically created in the `backend/` directory on first run.

### Initial Setup

On first run, the database tables are automatically created. To create a user account:
1. Navigate to http://localhost:5173
2. Click "Sign Up"
3. Fill in your details and create an account

## 📁 Project Structure

```
radiology-report-app/
├── backend/
│   ├── main.py              # FastAPI application & routes
│   ├── models.py            # Database models & Pydantic schemas
│   ├── database.py          # Database connection & CRUD operations
│   ├── auth_utils.py        # Authentication utilities
│   ├── requirements.txt     # Python dependencies
│   └── .env.example         # Environment variables template
├── src/
│   ├── components/          # React components
│   ├── contexts/            # React context providers
│   ├── pages/               # Application pages
│   ├── App.jsx              # Main app component
│   └── main.jsx             # Entry point
├── public/                  # Static assets
├── package.json             # Node dependencies
└── vite.config.js          # Vite configuration
```

## 🔐 Environment Variables

Create a `backend/.env` file with the following variables:

```env
SECRET_KEY=your-secret-key-here
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_FROM=Your App <your-email@gmail.com>
MAIL_PORT=587
MAIL_SERVER=smtp.gmail.com
MAIL_STARTTLS=True
MAIL_SSL_TLS=False
```

## 🎯 Usage

### Labeling Workflow
1. Login to your account
2. Navigate to "Labeling Task"
3. Select a report from the dropdown
4. Add CPT, ICD, or HCPCS codes by:
   - Clicking the "+" button on any table
   - Selecting text from the report (auto-fills description)
   - Entering code details
   - Clicking "Save"

### Validation Workflow
1. Navigate to "Validation"
2. Select a report
3. Choose between:
   - **Notes Summary**: Rank AI-generated summaries
   - **Codes Ranking**: Rank answers to coding questions
4. Save your rankings
5. Generate PDF reports of ranked questions

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is licensed under the MIT License.

## 👤 Author

Your Name - [Your GitHub Profile](https://github.com/YOUR_USERNAME)

## 🙏 Acknowledgments

- Built as part of healthcare coding automation research
- Designed for medical coding professionals and validators
