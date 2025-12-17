# backend/check_users.py
"""Quick script to check existing users in the database"""
import asyncio
import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from backend.database import AsyncSessionLocal
from backend.models import User, Report

async def check_database():
    async with AsyncSessionLocal() as db:
        # Check users
        result = await db.execute(select(User))
        users = result.scalars().all()
        
        print("\n" + "="*60)
        print("EXISTING USERS IN DATABASE")
        print("="*60)
        if users:
            for user in users:
                print(f"\nUsername: {user.username}")
                print(f"Email: {user.email}")
                print(f"Full Name: {user.full_name}")
                print(f"Active: {user.is_active}")
                print("-" * 40)
        else:
            print("\n❌ No users found in database!")
        
        # Check reports
        result = await db.execute(select(Report))
        reports = result.scalars().all()
        
        print("\n" + "="*60)
        print("EXISTING REPORTS IN DATABASE")
        print("="*60)
        if reports:
            for report in reports:
                print(f"\nReport ID: {report.id}")
                print(f"Title: {report.title}")
                print("-" * 40)
        else:
            print("\n❌ No reports found in database!")
        
        print("\n" + "="*60)

if __name__ == "__main__":
    asyncio.run(check_database())
