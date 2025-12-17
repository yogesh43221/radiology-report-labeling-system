import sqlite3
import sys
sys.path.insert(0, 'backend')
from backend.auth_utils import get_password_hash

username = input("Enter username (yj43221): ") or "yj43221"
new_password = input("Enter new password: ")

if not new_password:
    print("Password cannot be empty!")
    sys.exit(1)

hashed = get_password_hash(new_password)
conn = sqlite3.connect('backend/sql_app.db')
cursor = conn.cursor()
cursor.execute("UPDATE users SET hashed_password = ? WHERE username = ?", (hashed, username))
conn.commit()

if cursor.rowcount > 0:
    print(f"\n✓ Password updated for user: {username}")
    print(f"  New password: {new_password}")
else:
    print(f"\n✗ User '{username}' not found!")

conn.close()
