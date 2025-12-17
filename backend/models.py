# backend/models.py

from pydantic import BaseModel, EmailStr
from typing import Optional, List 
from datetime import datetime

# Import SQLAlchemy components
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text # Ensure Text is imported
from sqlalchemy.orm import relationship 

# Import Base from our database setup
from .database import Base # Assuming database.py is in the same directory

# --- SQLAlchemy Table Models ---

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=True)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    
    reset_password_token = Column(String, unique=True, index=True, nullable=True)
    reset_password_token_expires = Column(DateTime(timezone=True), nullable=True)

    # Relationships - Use string literals for class names
    labeled_codes = relationship("LabeledCode", back_populates="labeling_user")
    validation_summary_ranks = relationship("ValidationSummaryRank", back_populates="ranking_user")
    validation_question_ranks = relationship("ValidationQuestionRank", back_populates="ranking_user") # <<< NEW RELATIONSHIP
    # created_reports = relationship("Report", back_populates="owner") 


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True, nullable=True)
    examination_text = Column(Text, nullable=True)
    indications_text = Column(Text, nullable=True)
    technique_text = Column(Text, nullable=True)
    findings_text = Column(Text, nullable=True)
    impression_text = Column(Text, nullable=True)

    # owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    # owner = relationship("User", back_populates="created_reports")

    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships - Use string literals
    labeled_codes = relationship("LabeledCode", back_populates="report", cascade="all, delete-orphan")
    validation_summary_ranks = relationship("ValidationSummaryRank", back_populates="report", cascade="all, delete-orphan")
    validation_question_ranks = relationship("ValidationQuestionRank", back_populates="report", cascade="all, delete-orphan") # <<< NEW RELATIONSHIP


class LabeledCode(Base):
    __tablename__ = "labeled_codes"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False) 
    code_type = Column(String, index=True, nullable=False)
    code_value = Column(String, index=True, nullable=False)
    description = Column(Text, nullable=True)
    modifier = Column(String, nullable=True)
    score = Column(String, nullable=True)
    labeled_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships - Use string literals
    report = relationship("Report", back_populates="labeled_codes")
    labeling_user = relationship("User", back_populates="labeled_codes")


class ValidationSummaryRank(Base): 
    __tablename__ = "validation_summary_ranks"

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    summary_identifier = Column(String, index=True, nullable=False)
    rank_value = Column(Integer, nullable=False) 

    ranked_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    # Relationships - Use string literals
    report = relationship("Report", back_populates="validation_summary_ranks")
    ranking_user = relationship("User", back_populates="validation_summary_ranks")


class ValidationQuestionRank(Base): # <<< ENTIRE NEW SQLALCHEMY MODEL
    __tablename__ = "validation_question_ranks"

    id = Column(Integer, primary_key=True, index=True)
    # Assuming question ranks are tied to a specific report being validated.
    # If questions are generic and not tied to a report, report_id could be nullable or removed.
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=False) 
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    question_identifier = Column(String, index=True, nullable=False) # e.g., "q1", "q2"
    answer_identifier = Column(String, index=True, nullable=False)   # e.g., "q1a1", "q1a2"
    rank_value = Column(Integer, nullable=False) # e.g., 1, 2, 3

    ranked_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    # Relationships
    report = relationship("Report", back_populates="validation_question_ranks")
    ranking_user = relationship("User", back_populates="validation_question_ranks")


# --- Pydantic Schemas ---

# User Schemas
class UserBase(BaseModel): 
    username: str
    email: EmailStr
    full_name: Optional[str] = None
class UserCreate(UserBase): 
    password: str
class UserInDB(UserBase): 
    id: int
    is_active: bool
    hashed_password: str
    reset_password_token: Optional[str] = None
    reset_password_token_expires: Optional[datetime] = None
    class Config: from_attributes = True
class UserPublic(UserBase): 
    id: int
    is_active: bool
    class Config: from_attributes = True

# Token Schemas
class Token(BaseModel): 
    access_token: str
    token_type: str
class TokenData(BaseModel): 
    username: Optional[str] = None

# Password Reset Schemas
class PasswordRecoveryRequest(BaseModel): 
    email: EmailStr
class ResetPasswordRequest(BaseModel): 
    token: str
    new_password: str

# Report Schemas
class ReportBase(BaseModel): 
    title: Optional[str] = None
    examination_text: Optional[str] = None
    indications_text: Optional[str] = None
    technique_text: Optional[str] = None
    findings_text: Optional[str] = None
    impression_text: Optional[str] = None
class ReportCreate(ReportBase): 
    pass
class ReportPublic(ReportBase): 
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    class Config: from_attributes = True

# LabeledCode Schemas
class LabeledCodeBase(BaseModel):
    code_type: str 
    code_value: str
    description: Optional[str] = None
    modifier: Optional[str] = None
    score: Optional[str] = None
class LabeledCodeCreate(LabeledCodeBase):
    pass 
class LabeledCodeUpdate(BaseModel): 
    code_type: Optional[str] = None
    code_value: Optional[str] = None
    description: Optional[str] = None
    modifier: Optional[str] = None
    score: Optional[str] = None
class LabeledCodePublic(LabeledCodeBase):
    id: int
    report_id: int
    user_id: int 
    labeled_at: datetime
    updated_at: Optional[datetime] = None
    class Config: from_attributes = True

# ValidationSummaryRank Schemas
class ValidationSummaryRankBase(BaseModel):
    summary_identifier: str
    rank_value: int
class ValidationSummaryRankCreate(ValidationSummaryRankBase):
    pass
class ValidationSummaryRankBulkCreate(BaseModel):
    ranks: List[ValidationSummaryRankBase]
class ValidationSummaryRankPublic(ValidationSummaryRankBase):
    id: int
    report_id: int
    user_id: int
    ranked_at: datetime
    class Config: from_attributes = True


# --- Pydantic Schemas for ValidationQuestionRank --- <<< ENTIRE NEW PYDANTIC SCHEMAS SECTION

class ValidationQuestionAnswerRankBase(BaseModel): # Defines the rank for a single answer
    question_identifier: str # e.g. "q1"
    answer_identifier: str   # e.g. "q1a1"
    rank_value: int          # e.g. 1, 2, or 3

class ValidationQuestionRankCreate(ValidationQuestionAnswerRankBase):
    # report_id and user_id will be determined by the endpoint context
    pass

# Schema for submitting all ranks for a specific question's answers, or all answers for all questions for a report
class ValidationQuestionRankBulkCreate(BaseModel):
    # A flat list of all answer ranks is simpler to process in the backend for an upsert
    Youtube_ranks: List[ValidationQuestionAnswerRankBase]

class ValidationQuestionRankPublic(ValidationQuestionAnswerRankBase):
    id: int
    report_id: int
    user_id: int
    ranked_at: datetime
    # Optionally include user or report details if needed for specific use cases
    # ranking_user: Optional[UserPublic] = None
    # report: Optional[ReportPublic] = None 

    class Config:
        from_attributes = True