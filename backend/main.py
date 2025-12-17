# backend/main.py
import os
from dotenv import load_dotenv 

from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import EmailStr 
from typing import List, Optional, Annotated
from datetime import datetime, timedelta

from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType

from . import models
from . import database
from . import auth_utils

from pathlib import Path
BACKEND_DIR = Path(__file__).resolve().parent
DOTENV_PATH = BACKEND_DIR / '.env'
if DOTENV_PATH.exists():
    load_dotenv(dotenv_path=DOTENV_PATH)
    # print(f"MAIN.PY: Loaded .env from: {DOTENV_PATH}") # Keep commented unless debugging
# else:
    # print(f"MAIN.PY: .env file not found at: {DOTENV_PATH}")


app = FastAPI(
    title="Validation App API",
    description="API for handling validation tasks, user authentication, and more.",
    version="0.1.0"
)

@app.on_event("startup")
async def on_startup():
    await database.create_db_and_tables()

origins = [
    "http://localhost:3000", "http://localhost:3001", "http://localhost:5173",
]
app.add_middleware(
    CORSMiddleware, allow_origins=origins, allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

conf = ConnectionConfig(
    MAIL_USERNAME = os.getenv("MAIL_USERNAME"),
    MAIL_PASSWORD = os.getenv("MAIL_PASSWORD"),
    MAIL_FROM = os.getenv("MAIL_FROM"),
    MAIL_PORT = int(os.getenv("MAIL_PORT", 587)),
    MAIL_SERVER = os.getenv("MAIL_SERVER"),
    MAIL_STARTTLS = os.getenv("MAIL_STARTTLS", "True").lower() == "true",
    MAIL_SSL_TLS = os.getenv("MAIL_SSL_TLS", "False").lower() == "true",
    USE_CREDENTIALS = True,
    VALIDATE_CERTS = True, 
    MAIL_FROM_NAME = os.getenv("MAIL_FROM_NAME", "Validation App")
)
fm = FastMail(conf)

async def send_password_reset_email(email_to: str, username: str, token: str):
    reset_link = f"http://localhost:5173/reset-password?token={token}" # Ensure your frontend port is correct
    subject = "Password Reset Request - Validation App"
    html_body = f"""
    <html><body>
        <p>Hi {username},</p>
        <p>You requested a password reset for your Validation App account.</p>
        <p>Please click the link below to set a new password (link expires in 1 hour):</p>
        <p><a href="{reset_link}">{reset_link}</a></p>
        <p>If you did not request this, please ignore this email.</p>
        <p>Thanks,<br/>The Validation App Team</p>
    </body></html>
    """
    message = MessageSchema(subject=subject, recipients=[email_to], body=html_body, subtype=MessageType.html)
    try:
        await fm.send_message(message)
        print(f"MAIN: Password reset email successfully sent to {email_to}")
    except Exception as e:
        print(f"MAIN: Failed to send password reset email to {email_to}. Error: {e}")

# --- Authentication Endpoints ---
@app.post("/token", response_model=models.Token)
async def login_for_access_token(form_data: Annotated[OAuth2PasswordRequestForm, Depends()], db: database.AsyncSession = Depends(database.get_db)):
    user = await auth_utils.authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username or password", headers={"WWW-Authenticate": "Bearer"})
    access_token_expires = timedelta(minutes=auth_utils.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth_utils.create_access_token(data={"sub": user.username}, expires_delta=access_token_expires)
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/users/me/", response_model=models.UserPublic)
async def read_users_me(current_user: Annotated[models.User, Depends(auth_utils.get_current_active_user)]):
    return current_user

@app.post("/users/", response_model=models.UserPublic, status_code=status.HTTP_201_CREATED)
async def create_new_user(user_create_data: models.UserCreate, db: database.AsyncSession = Depends(database.get_db)):
    db_user_by_username = await database.get_user_by_username_db(db, username=user_create_data.username)
    if db_user_by_username:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Username already registered")
    db_user_by_email = await database.get_user_by_email_db(db, email=user_create_data.email)
    if db_user_by_email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")
    created_user = await database.create_user_db(db=db, user=user_create_data)
    return created_user

# --- Password Recovery Endpoints ---
@app.post("/password-recovery", status_code=status.HTTP_200_OK)
async def request_password_recovery(recovery_request: models.PasswordRecoveryRequest, background_tasks: BackgroundTasks, db: database.AsyncSession = Depends(database.get_db)):
    user = await database.get_user_by_email_db(db, email=recovery_request.email)
    success_message = {"message": "If an account with that email exists, a password reset link has been sent."}
    if user and user.is_active:
        token = auth_utils.create_password_reset_token()
        await database.set_password_reset_token_db(db=db, user=user, token=token, expires_in_minutes=60)
        background_tasks.add_task(send_password_reset_email, email_to=user.email, username=user.username, token=token)
    return success_message

@app.post("/reset-password", status_code=status.HTTP_200_OK)
async def reset_password_with_token(request_data: models.ResetPasswordRequest, db: database.AsyncSession = Depends(database.get_db)):
    user = await database.get_user_by_reset_token_db(db, token=request_data.token)
    if not user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired password reset token.")
    if not user.is_active:
         raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User account is inactive.")
    new_hashed_password = auth_utils.get_password_hash(request_data.new_password)
    success = await database.update_user_password_db(db=db, user=user, new_hashed_password=new_hashed_password)
    if success:
        return {"message": "Your password has been reset successfully."}
    else:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Could not update password.")

# --- Report Endpoints ---
@app.post("/reports/", response_model=models.ReportPublic, status_code=status.HTTP_201_CREATED)
async def create_report_endpoint(report_data: models.ReportCreate, db: database.AsyncSession = Depends(database.get_db)):
    created_report = await database.create_report_db(db=db, report=report_data)
    return created_report

@app.get("/reports/", response_model=List[models.ReportPublic])
async def read_reports_endpoint(skip: int = 0, limit: int = 10, db: database.AsyncSession = Depends(database.get_db)):
    reports = await database.get_reports_db(db=db, skip=skip, limit=limit)
    return reports

@app.get("/reports/{report_id}", response_model=models.ReportPublic)
async def read_report_endpoint(report_id: int, db: database.AsyncSession = Depends(database.get_db)):
    db_report = await database.get_report_db(db=db, report_id=report_id)
    if db_report is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    return db_report

# --- LabeledCode Endpoints ---
@app.post("/reports/{report_id}/labeled_codes/", response_model=models.LabeledCodePublic, status_code=status.HTTP_201_CREATED)
async def create_labeled_code_for_report(report_id: int, labeled_code_data: models.LabeledCodeCreate, db: database.AsyncSession = Depends(database.get_db), current_user: models.User = Depends(auth_utils.get_current_active_user)):
    db_report = await database.get_report_db(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    created_labeled_code = await database.create_labeled_code_db(db=db, labeled_code=labeled_code_data, report_id=report_id, user_id=current_user.id)
    return created_labeled_code

@app.get("/reports/{report_id}/labeled_codes/", response_model=List[models.LabeledCodePublic])
async def read_labeled_codes_for_report(report_id: int, skip: int = 0, limit: int = 100, db: database.AsyncSession = Depends(database.get_db), current_user: models.User = Depends(auth_utils.get_current_active_user)):
    db_report = await database.get_report_db(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    labeled_codes = await database.get_labeled_codes_for_report_db(db=db, report_id=report_id, skip=skip, limit=limit)
    return labeled_codes

@app.get("/labeled_codes/{labeled_code_id}", response_model=models.LabeledCodePublic)
async def read_single_labeled_code(labeled_code_id: int, db: database.AsyncSession = Depends(database.get_db), current_user: models.User = Depends(auth_utils.get_current_active_user)):
    db_labeled_code = await database.get_labeled_code_db(db, labeled_code_id=labeled_code_id)
    if db_labeled_code is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Labeled code not found")
    return db_labeled_code

@app.put("/labeled_codes/{labeled_code_id}", response_model=models.LabeledCodePublic)
async def update_labeled_code_endpoint(labeled_code_id: int, code_update_data: models.LabeledCodeUpdate, db: database.AsyncSession = Depends(database.get_db), current_user: models.User = Depends(auth_utils.get_current_active_user)):
    db_labeled_code = await database.get_labeled_code_db(db, labeled_code_id=labeled_code_id)
    if db_labeled_code is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Labeled code not found")
    if db_labeled_code.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to update this labeled code")
    updated_code = await database.update_labeled_code_db(db=db, labeled_code_id=labeled_code_id, code_update_data=code_update_data)
    if updated_code is None: 
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Labeled code not found during update")
    return updated_code

@app.delete("/labeled_codes/{labeled_code_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_labeled_code_endpoint(labeled_code_id: int, db: database.AsyncSession = Depends(database.get_db), current_user: models.User = Depends(auth_utils.get_current_active_user)):
    db_labeled_code = await database.get_labeled_code_db(db, labeled_code_id=labeled_code_id)
    if db_labeled_code is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Labeled code not found")
    if db_labeled_code.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this labeled code")
    success = await database.delete_labeled_code_db(db=db, labeled_code_id=labeled_code_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Could not delete labeled code")
    return

# --- Validation Summary Rank Endpoints ---
@app.post("/reports/{report_id}/summary_ranks/", response_model=List[models.ValidationSummaryRankPublic], status_code=status.HTTP_201_CREATED)
async def create_or_update_report_summary_ranks(report_id: int, ranks_submission: models.ValidationSummaryRankBulkCreate, db: database.AsyncSession = Depends(database.get_db), current_user: models.User = Depends(auth_utils.get_current_active_user)):
    db_report = await database.get_report_db(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    saved_ranks = await database.create_or_update_summary_ranks_db(db=db, ranks_data=ranks_submission.ranks, report_id=report_id, user_id=current_user.id)
    return saved_ranks

@app.get("/reports/{report_id}/summary_ranks/me", response_model=List[models.ValidationSummaryRankPublic])
async def read_my_summary_ranks_for_report(report_id: int, db: database.AsyncSession = Depends(database.get_db), current_user: models.User = Depends(auth_utils.get_current_active_user)):
    db_report = await database.get_report_db(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    ranks = await database.get_summary_ranks_for_report_by_user_db(db=db, report_id=report_id, user_id=current_user.id)
    return ranks

@app.get("/reports/{report_id}/summary_ranks/all", response_model=List[models.ValidationSummaryRankPublic])
async def read_all_summary_ranks_for_report(report_id: int, skip: int = 0, limit: int = 100, db: database.AsyncSession = Depends(database.get_db)):
    db_report = await database.get_report_db(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    ranks = await database.get_all_summary_ranks_for_report_db(db=db, report_id=report_id, skip=skip, limit=limit)
    return ranks

# --- NEW: Validation Question/Answer Rank Endpoints ---

@app.post("/reports/{report_id}/question_ranks/", response_model=List[models.ValidationQuestionRankPublic], status_code=status.HTTP_201_CREATED)
async def create_or_update_report_question_ranks(
    report_id: int,
    ranks_submission: models.ValidationQuestionRankBulkCreate, # Expects a list of question-answer ranks
    db: database.AsyncSession = Depends(database.get_db),
    current_user: models.User = Depends(auth_utils.get_current_active_user)
):
    """
    Creates or updates all question-answer ranks for a given report by the current user.
    This will replace any previous question-answer ranks by this user for this report.
    """
    db_report = await database.get_report_db(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

    # TODO: Add validation for ranks_submission.Youtube_ranks if needed
    # (e.g., ensure ranks for each question are unique, within expected range, etc.)
    
    saved_q_ranks = await database.create_or_update_Youtube_ranks_db(
        db=db,
        ranks_data=ranks_submission.Youtube_ranks, # Pass the list of ranks
        report_id=report_id,
        user_id=current_user.id
    )
    return saved_q_ranks

@app.get("/reports/{report_id}/question_ranks/me", response_model=List[models.ValidationQuestionRankPublic])
async def read_my_question_ranks_for_report(
    report_id: int,
    db: database.AsyncSession = Depends(database.get_db),
    current_user: models.User = Depends(auth_utils.get_current_active_user)
):
    """
    Retrieves the current authenticated user's question-answer ranks for a specific report.
    """
    db_report = await database.get_report_db(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
        
    q_ranks = await database.get_Youtube_ranks_for_report_by_user_db(
        db=db, report_id=report_id, user_id=current_user.id
    )
    return q_ranks

@app.get("/reports/{report_id}/question_ranks/all", response_model=List[models.ValidationQuestionRankPublic])
async def read_all_question_ranks_for_report(
    report_id: int,
    skip: int = 0,
    limit: int = 100, 
    db: database.AsyncSession = Depends(database.get_db),
    # current_user: models.User = Depends(auth_utils.get_current_active_user) # Optional: for admin-only access
):
    """
    Retrieves all question-answer ranks for a specific report from all users.
    (Consider making this an admin-only endpoint).
    """
    db_report = await database.get_report_db(db, report_id=report_id)
    if not db_report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

    q_ranks = await database.get_all_Youtube_ranks_for_report_db(
        db=db, report_id=report_id, skip=skip, limit=limit
    )
    return q_ranks

# --- Basic Root Endpoint ---
@app.get("/")
async def read_root():
    return {"message": "Welcome to the Validation App API!"}