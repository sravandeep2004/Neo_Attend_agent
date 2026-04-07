from config import Config
from database.connection import get_db_connection

def init_schema():
    """
    Initializes the database schema (Tables only).
    """
    print("--- Starting Schema Initialization ---")
    
    # 1. Create DB
    conn = get_db_connection(None)
    if not conn:
        print("Failed to connect to MySQL Server.")
        return

    cursor = conn.cursor()
    try:
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {Config.MYSQL_DB}")
        print(f"Database '{Config.MYSQL_DB}' checked/created.")
    finally:
        cursor.close()
        conn.close()

    # 2. Create Tables
    conn = get_db_connection(Config.MYSQL_DB)
    if not conn: return
    cursor = conn.cursor()
    print("Creating Tables...")

    tables = [
        """
        CREATE TABLE IF NOT EXISTS admin (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS faculty (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS students (
            id INT AUTO_INCREMENT PRIMARY KEY,
            roll_no VARCHAR(50) UNIQUE NOT NULL,
            name VARCHAR(100) NOT NULL,
            year VARCHAR(20) NOT NULL,
            dept VARCHAR(50) NOT NULL,
            section VARCHAR(10) NOT NULL,
            parent_email VARCHAR(100),
            password VARCHAR(255),
            face_encoding LONGTEXT
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS class_sections (
            id INT AUTO_INCREMENT PRIMARY KEY,
            year INT NOT NULL,
            dept VARCHAR(20) NOT NULL,
            section VARCHAR(5) NOT NULL,
            UNIQUE KEY unique_class (year, dept, section)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS academic_calendar (
            date DATE PRIMARY KEY,
            day_type VARCHAR(20) NOT NULL,
            description VARCHAR(255)
        )
        """,
        "DROP TABLE IF EXISTS timetable",
        """
        CREATE TABLE IF NOT EXISTS timetable (
            id INT AUTO_INCREMENT PRIMARY KEY,
            day_of_week VARCHAR(10) NOT NULL,
            period_num INT NOT NULL,
            start_time TIME NOT NULL,
            end_time TIME NOT NULL,
            type VARCHAR(20) DEFAULT 'Class'
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS class_subjects (
            id INT AUTO_INCREMENT PRIMARY KEY,
            class_id INT NOT NULL,
            day_of_week VARCHAR(10) NOT NULL,
            period_num INT NOT NULL,
            subject VARCHAR(100),
            type VARCHAR(20) DEFAULT 'Theory',
            FOREIGN KEY (class_id) REFERENCES class_sections(id) ON DELETE CASCADE,
            UNIQUE KEY unique_slot (class_id, day_of_week, period_num)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS attendance (
            id INT AUTO_INCREMENT PRIMARY KEY,
            student_id INT NOT NULL,
            date DATE NOT NULL,
            time TIME NOT NULL,
            status VARCHAR(20) DEFAULT 'Present',
            period VARCHAR(50),
            FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
        )
        """
    ]

    for query in tables:
        try:
            cursor.execute(query)
        except Exception as e:
            print(f"Error executing query: {e}")

    conn.commit()
    cursor.close()
    conn.close()
    print("--- Schema Initialization Complete ---")

if __name__ == "__main__":
    init_schema()
