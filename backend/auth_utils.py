# backend/auth_utils.py
import os
from datetime import datetime, timedelta, timezone
from typing import Optional 
import secrets
from . import database
from jose import JWTError, jwt
from passlib.context import CryptContext
# Import the new SQLAlchemy-based user getter
from .database import get_user_by_username_db # Will be used with AsyncSession
from sqlalchemy.ext.asyncio import AsyncSession # Import AsyncSession for type hinting

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from . import models # For Pydantic models TokenData, User (SQLAlchemy model for type hint)

# --- Configuration ---
SECRET_KEY = os.getenv("SECRET_KEY", "your-super-secret-key-for-jwt-shhh-dev") # Use env var
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token") # Relative to API prefix

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def create_password_reset_token(length: int = 32) -> str:
    return secrets.token_urlsafe(length)

# --- User Authentication & Retrieval (Updated for SQLAlchemy) ---
async def authenticate_user(db: AsyncSession, username_or_email: str, password: str) -> Optional[models.User]: # Return SQLAlchemy User model
    """
    Authenticates a user by username/email and password using the database.
    """
    # Try fetching by username first
    user = await get_user_by_username_db(db, username=username_or_email)
    # If not found by username, you could try by email if your logic allows login with email
    # if not user and "@" in username_or_email: # Basic check if it might be an email
    #     user = await get_user_by_email_db(db, email=username_or_email)

    if not user:
        return None
    if not user.is_active: # Check if user is active
        return None # Or raise a specific exception/return a specific status
    if not verify_password(password, user.hashed_password):
        return None
    return user

async def get_current_active_user(
    token: str = Depends(oauth2_scheme), 
    db: AsyncSession = Depends(database.get_db) # Inject DB session
) -> models.User: # Return SQLAlchemy User model
    """
    Dependency to get the current active user from a JWT token.
    Fetches user from DB.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: Optional[str] = payload.get("sub")
        if username is None:
            raise credentials_exception
        # token_data = models.TokenData(username=username) # Pydantic model for token payload
    except JWTError:
        raise credentials_exception
    
    user = await get_user_by_username_db(db, username=username) # Use username from token
    if user is None:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Inactive user")
    return user