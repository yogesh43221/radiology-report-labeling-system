# backend/database.py
import os
from dotenv import load_dotenv
from pathlib import Path
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy.future import select 
from sqlalchemy import update, delete # Added delete
from typing import AsyncGenerator, Optional, List, TYPE_CHECKING
from datetime import datetime, timedelta

# Import your SQLAlchemy model and Pydantic schemas
from . import models 

if TYPE_CHECKING:
    from .models import User as UserModel
    from .models import UserCreate as UserCreateSchema
    from .models import Report as ReportModel
    from .models import ReportCreate as ReportCreateSchema
    from .models import LabeledCode as LabeledCodeModel
    from .models import LabeledCodeCreate as LabeledCodeCreateSchema
    from .models import LabeledCodeUpdate as LabeledCodeUpdateSchema
    from .models import ValidationSummaryRank as ValidationSummaryRankModel
    from .models import ValidationSummaryRankBase as ValidationSummaryRankBaseSchema
    # Aliases for ValidationQuestionRank
    from .models import ValidationQuestionRank as ValidationQuestionRankModel
    from .models import ValidationQuestionAnswerRankBase as ValidationQuestionAnswerRankBaseSchema


# Load environment variables from .env file
BACKEND_DIR = Path(__file__).resolve().parent
DOTENV_PATH = BACKEND_DIR / '.env'
if DOTENV_PATH.exists():
    load_dotenv(dotenv_path=DOTENV_PATH)
    # print(f"Loaded .env from: {DOTENV_PATH}") # Keep commented unless debugging .env loading
else:
    print(f".env file not found at: {DOTENV_PATH}") 

DATABASE_URL = os.getenv("DATABASE_URL")
# If DATABASE_URL is not in .env, construct it for local SQLite inside backend
if not DATABASE_URL:
    DB_FILENAME = "sql_app.db"
    SQLITE_DB_PATH = BACKEND_DIR / DB_FILENAME
    DATABASE_URL = f"sqlite+aiosqlite:///{SQLITE_DB_PATH.as_posix()}"
    # print(f"DATABASE_URL constructed locally: {DATABASE_URL}")
# else:
    # print(f"DATABASE_URL from env: {DATABASE_URL}") 


if DATABASE_URL is None: 
    raise ValueError("DATABASE_URL environment variable not set and could not be constructed.")

engine = create_async_engine(DATABASE_URL, echo=False) 
AsyncSessionLocal = sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise

async def create_db_and_tables():
    async with engine.begin() as conn:
        from . import models 
        await conn.run_sync(Base.metadata.create_all)
    print("Database tables created (if they didn't exist).")

# --- User Functions ---
async def get_user_by_username_db(db: AsyncSession, username: str) -> Optional['models.User']:
    result = await db.execute(select(models.User).filter(models.User.username == username))
    return result.scalars().first()

async def get_user_by_email_db(db: AsyncSession, email: str) -> Optional['models.User']:
    result = await db.execute(select(models.User).filter(models.User.email == email.lower()))
    return result.scalars().first()

async def get_user_by_id_db(db: AsyncSession, user_id: int) -> Optional['models.User']: # Not used yet, but good to have
    result = await db.execute(select(models.User).filter(models.User.id == user_id))
    return result.scalars().first()

async def create_user_db(db: AsyncSession, user: 'models.UserCreate') -> 'models.User':
    from .auth_utils import get_password_hash 
    hashed_password = get_password_hash(user.password)
    db_user = models.User(
        username=user.username, email=user.email.lower(), full_name=user.full_name,
        hashed_password=hashed_password, is_active=True,
        reset_password_token=None, reset_password_token_expires=None
    )
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    return db_user

# --- Password Reset Functions ---
async def set_password_reset_token_db(db: AsyncSession, user: 'models.User', token: str, expires_in_minutes: int = 60):
    expires_at = datetime.utcnow() + timedelta(minutes=expires_in_minutes)
    user.reset_password_token = token
    user.reset_password_token_expires = expires_at
    db.add(user) 
    await db.commit()
    await db.refresh(user)
    return True

async def get_user_by_reset_token_db(db: AsyncSession, token: str) -> Optional['models.User']:
    current_time = datetime.utcnow()
    result = await db.execute(
        select(models.User).filter(
            models.User.reset_password_token == token,
            models.User.reset_password_token_expires > current_time
        )
    )
    return result.scalars().first()

async def update_user_password_db(db: AsyncSession, user: 'models.User', new_hashed_password: str) -> bool:
    user.hashed_password = new_hashed_password
    user.reset_password_token = None
    user.reset_password_token_expires = None
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return True

# --- Report CRUD Functions ---
async def create_report_db(db: AsyncSession, report: 'models.ReportCreate') -> 'models.Report':
    db_report = models.Report(
        title=report.title,
        examination_text=report.examination_text,
        indications_text=report.indications_text,
        technique_text=report.technique_text,
        findings_text=report.findings_text,
        impression_text=report.impression_text
    )
    db.add(db_report)
    await db.commit()
    await db.refresh(db_report)
    return db_report

async def get_report_db(db: AsyncSession, report_id: int) -> Optional['models.Report']:
    result = await db.execute(select(models.Report).filter(models.Report.id == report_id))
    return result.scalars().first()

async def get_reports_db(db: AsyncSession, skip: int = 0, limit: int = 100) -> List['models.Report']:
    result = await db.execute(select(models.Report).offset(skip).limit(limit))
    return result.scalars().all()

# --- LabeledCode CRUD Functions ---
async def create_labeled_code_db(
    db: AsyncSession, 
    labeled_code: 'models.LabeledCodeCreate', 
    report_id: int, 
    user_id: int
) -> 'models.LabeledCode':
    db_labeled_code = models.LabeledCode(
        **labeled_code.model_dump(),
        report_id=report_id,
        user_id=user_id,
        labeled_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    db.add(db_labeled_code)
    await db.commit()
    await db.refresh(db_labeled_code)
    return db_labeled_code

async def get_labeled_codes_for_report_db(
    db: AsyncSession, 
    report_id: int, 
    skip: int = 0, 
    limit: int = 100
) -> List['models.LabeledCode']:
    result = await db.execute(
        select(models.LabeledCode)
        .filter(models.LabeledCode.report_id == report_id)
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()

async def get_labeled_code_db(
    db: AsyncSession, 
    labeled_code_id: int
) -> Optional['models.LabeledCode']:
    result = await db.execute(select(models.LabeledCode).filter(models.LabeledCode.id == labeled_code_id))
    return result.scalars().first()

async def update_labeled_code_db(
    db: AsyncSession, 
    labeled_code_id: int, 
    code_update_data: 'models.LabeledCodeUpdate'
) -> Optional['models.LabeledCode']:
    result = await db.execute(select(models.LabeledCode).filter(models.LabeledCode.id == labeled_code_id))
    db_labeled_code = result.scalars().first()
    if db_labeled_code:
        update_data = code_update_data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_labeled_code, key, value)
        db_labeled_code.updated_at = datetime.utcnow()
        await db.commit()
        await db.refresh(db_labeled_code)
        return db_labeled_code
    return None

async def delete_labeled_code_db(db: AsyncSession, labeled_code_id: int) -> bool:
    result = await db.execute(select(models.LabeledCode).filter(models.LabeledCode.id == labeled_code_id))
    db_labeled_code = result.scalars().first()
    if db_labeled_code:
        await db.delete(db_labeled_code)
        await db.commit()
        return True
    return False

# --- ValidationSummaryRank CRUD Functions ---
async def create_or_update_summary_ranks_db(
    db: AsyncSession,
    ranks_data: List['models.ValidationSummaryRankBaseSchema'],
    report_id: int,
    user_id: int
) -> List['models.ValidationSummaryRank']:
    await db.execute(
        delete(models.ValidationSummaryRank)
        .where(
            models.ValidationSummaryRank.report_id == report_id,
            models.ValidationSummaryRank.user_id == user_id
        )
    )
    created_ranks = []
    for rank_item in ranks_data:
        db_rank = models.ValidationSummaryRank(
            report_id=report_id,
            user_id=user_id,
            summary_identifier=rank_item.summary_identifier,
            rank_value=rank_item.rank_value,
            ranked_at=datetime.utcnow()
        )
        db.add(db_rank)
        created_ranks.append(db_rank)
    await db.commit()
    for rank in created_ranks:
        await db.refresh(rank)
    return created_ranks

async def get_summary_ranks_for_report_by_user_db(
    db: AsyncSession,
    report_id: int,
    user_id: int
) -> List['models.ValidationSummaryRank']:
    result = await db.execute(
        select(models.ValidationSummaryRank)
        .filter(
            models.ValidationSummaryRank.report_id == report_id,
            models.ValidationSummaryRank.user_id == user_id
        )
        .order_by(models.ValidationSummaryRank.summary_identifier)
    )
    return result.scalars().all()

async def get_all_summary_ranks_for_report_db(
    db: AsyncSession,
    report_id: int,
    skip: int = 0,
    limit: int = 1000 
) -> List['models.ValidationSummaryRank']:
    result = await db.execute(
        select(models.ValidationSummaryRank)
        .filter(models.ValidationSummaryRank.report_id == report_id)
        .offset(skip)
        .limit(limit)
        .order_by(models.ValidationSummaryRank.user_id, models.ValidationSummaryRank.summary_identifier)
    )
    return result.scalars().all()

# --- NEW: ValidationQuestionRank CRUD Functions ---

async def create_or_update_Youtube_ranks_db(
    db: AsyncSession,
    ranks_data: List['models.ValidationQuestionAnswerRankBaseSchema'], # Expecting a list of individual answer ranks
    report_id: int,
    user_id: int
) -> List['models.ValidationQuestionRank']:
    """
    Creates or updates all question-answer ranks for a given report and user.
    Deletes all previous question-answer ranks for this user/report and inserts new ones.
    """
    # Step 1: Delete existing question-answer ranks for this user and report.
    # This ensures that if a user re-ranks, their old ranks are replaced.
    await db.execute(
        delete(models.ValidationQuestionRank)
        .where(
            models.ValidationQuestionRank.report_id == report_id,
            models.ValidationQuestionRank.user_id == user_id
        )
    )

    # Step 2: Create new rank entries for each question-answer pair
    created_question_ranks = []
    for rank_item in ranks_data:
        db_q_rank = models.ValidationQuestionRank(
            report_id=report_id,
            user_id=user_id,
            question_identifier=rank_item.question_identifier,
            answer_identifier=rank_item.answer_identifier,
            rank_value=rank_item.rank_value,
            ranked_at=datetime.utcnow()
        )
        db.add(db_q_rank)
        created_question_ranks.append(db_q_rank)
    
    await db.commit() # Commit all new ranks (and the deletion from step 1)
    
    for rank in created_question_ranks: # Refresh to get DB-assigned IDs
        await db.refresh(rank)
        
    return created_question_ranks

async def get_Youtube_ranks_for_report_by_user_db(
    db: AsyncSession,
    report_id: int,
    user_id: int
) -> List['models.ValidationQuestionRank']:
    """Fetches all question-answer ranks for a specific report made by a specific user."""
    result = await db.execute(
        select(models.ValidationQuestionRank)
        .filter(
            models.ValidationQuestionRank.report_id == report_id,
            models.ValidationQuestionRank.user_id == user_id
        )
        .order_by(models.ValidationQuestionRank.question_identifier, models.ValidationQuestionRank.answer_identifier)
    )
    return result.scalars().all()

# Optional: Function to get all question-answer ranks for a report (e.g., for admin)
async def get_all_Youtube_ranks_for_report_db(
    db: AsyncSession,
    report_id: int,
    skip: int = 0,
    limit: int = 1000 
) -> List['models.ValidationQuestionRank']:
    """Fetches all question-answer ranks for a specific report from all users."""
    result = await db.execute(
        select(models.ValidationQuestionRank)
        .filter(models.ValidationQuestionRank.report_id == report_id)
        .offset(skip)
        .limit(limit)
        .order_by(models.ValidationQuestionRank.user_id, models.ValidationQuestionRank.question_identifier, models.ValidationQuestionRank.answer_identifier)
    )
    return result.scalars().all()