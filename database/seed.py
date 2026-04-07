from database.connection import get_db_connection
from config import Config

def seed_data():
    """
    Inserts initial data into the database.
    This includes:
    1. Default Admin Account
    2. (Optional) Default Standard Classes
    """
    conn = get_db_connection(Config.MYSQL_DB)
    if not conn:
        print("DB Connection Failed")
        return

    cursor = conn.cursor()
    print("--- Seeding Database ---")

    # 1. Default Admin
    try:
        cursor.execute("SELECT * FROM admin WHERE username = 'admin'")
        if not cursor.fetchone():
            cursor.execute("INSERT INTO admin (username, password) VALUES ('admin', 'admin123')")
            print("[SEED] Default admin created (admin/admin123)")
        else:
            print("[SEED] Admin already exists.")
    except Exception as e:
        print(f"[ERROR] Failed to seed admin: {e}")

    # You can add more seed data here (e.g. Standard Departments)

    conn.commit()
    cursor.close()
    conn.close()
    print("--- Seeding Complete ---")

if __name__ == "__main__":
    seed_data()
