from config import Config
from database.connection import get_db_connection
from services.common import deserialize_encoding
from services.time_utils import get_current_period, is_college_open
from datetime import datetime

def get_known_faces(year=None, dept=None, section=None):
    """Fetches students and their encodings from DB, optionally filtered by class"""
    conn = get_db_connection(Config.MYSQL_DB)
    if not conn:
        print("DB Connection failed")
        return [], [], []

    try:
        cursor = conn.cursor(dictionary=True)
        
        query = "SELECT id, name, roll_no, face_encoding FROM students WHERE face_encoding IS NOT NULL"
        params = []
        
        if year and dept and section:
            query += " AND year=%s AND dept=%s AND section=%s"
            params.extend([year, dept, section])
            print(f"Filtering for Class: {year} - {dept} - {section}")
        else:
            print("Loading ALL students (No filter applied)")
            
        cursor.execute(query, tuple(params))
        rows = cursor.fetchall()
    finally:
        conn.close()

    ids = []
    names = []
    encodings = []

    for row in rows:
        encoding = deserialize_encoding(row['face_encoding'])
        if encoding is not None:
            ids.append(row['id'])
            # User Request: Show Roll No instead of Name
            names.append(row['roll_no']) 
            # Ensure shape is correct if needed, but SFace match takes (128,) or (1, 128)
            encodings.append(encoding)
            
    return ids, names, encodings

def get_present_students(current_period=None):
    """Fetches IDs of students marked present today FOR THE CURRENT PERIOD"""
    conn = get_db_connection(Config.MYSQL_DB)
    if not conn:
        return set()
    
    date_str = datetime.now().strftime('%Y-%m-%d')
    try:
        cursor = conn.cursor()
        
        # Enforce period-level caching explicitly so the agent resets fresh when periods transition hourly
        # Override current_period with the true live period if not provided
        from services.time_utils import get_current_period
        live_period = current_period or get_current_period()
        
        cursor.execute(
            "SELECT DISTINCT student_id FROM attendance WHERE date=%s AND status='Present' AND period=%s", 
            (date_str, live_period)
        )
            
        rows = cursor.fetchall()
    finally:
        conn.close()
    
    return {row[0] for row in rows}

def mark_attendance(student_id, student_name):
    """Marks attendance in DB with cooldown check"""
    now = datetime.now()
    date_str = now.strftime('%Y-%m-%d')
    time_str = now.strftime('%H:%M:%S')
    
    # Determine Period
    period = get_current_period()
    
    # Global block: Completely prevent attendance generation during logical gaps
    if period in ["Free Period", "Lunch"]:
        return False

    # Logic: Only mark attendance if College is Open (Based on Timetable)
    if Config.ENABLE_STRICT_SCHEDULE:
        if not is_college_open():
            return False
        
    conn = get_db_connection(Config.MYSQL_DB)
    if not conn: return False
    try:
        cursor = conn.cursor()
        
        # Check if ALREADY MARKED (Present or Absent) for this period
        cursor.execute("""
        SELECT status FROM attendance 
        WHERE student_id = %s AND date = %s AND period = %s
        """, (student_id, date_str, period))
        
        row = cursor.fetchone()
        
        if row:
            # If a row exists, it's either 'Present' (AI already got them)
            # OR it's 'Absent'. Since the AI never inserts 'Absent' mid-period natively,
            # an 'Absent' record is GUARANTEED to be a strict Teacher Override punishment. 
            # We must freeze and respect the Teacher's manual authority.
            return False
        else:
            # Not marked for this period -> Insert
            try:
                cursor.execute("""
                INSERT INTO attendance (student_id, date, time, status, period)
                VALUES (%s, %s, %s, 'Present', %s)
                """, (student_id, date_str, time_str, period))
                conn.commit()
                print(f"MARKED: {student_name} for {period} at {time_str}")
                return True
            except Exception as e:
                print(f"Error marking: {e}")
                
    finally:
        conn.close()
        
    return False
