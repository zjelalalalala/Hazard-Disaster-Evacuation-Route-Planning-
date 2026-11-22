import os
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash
from database.db import get_connection, init_db

load_dotenv()


def seed_admin():
    username = os.getenv("ADMIN_USERNAME", "admin")
    password = os.getenv("ADMIN_PASSWORD", "admin123")
    password_hash = generate_password_hash(password)

    with get_connection() as conn:
        existing = conn.execute(
            "SELECT admin_id FROM admin_users WHERE username = ?", (username,)
        ).fetchone()

        if not existing:
            conn.execute(
                "INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, ?)",
                (username, password_hash, "admin"),
            )
            conn.commit()
            print(f"Admin user '{username}' created.")
        else:
            print(f"Admin user '{username}' already exists.")


if __name__ == "__main__":
    init_db()
    seed_admin()
