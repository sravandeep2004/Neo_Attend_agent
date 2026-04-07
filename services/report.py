import pandas as pd
from database.connection import get_db_connection
from config import Config
import os

def generate_excel_report(class_filter, date_filter, period_filter=None):
    """Generates Excel report for a specific class/date, optionally for a specific period"""
    # class_filter dict: {'year': '...', 'dept': '...', 'section': '...'}
    
    conn = get_db_connection(Config.MYSQL_DB)
    if not conn:
        return None
        
    base_query = """
    SELECT s.roll_no, s.name, a.date, a.time, a.status, a.period 
    FROM students s
    LEFT JOIN attendance a ON s.id = a.student_id AND a.date = %s
    """
    
    where_clause = "WHERE s.year = %s AND s.dept = %s AND s.section = %s"
    params = [date_filter, class_filter['year'], class_filter['dept'], class_filter['section']]
    
    if period_filter:
        base_query = """
    SELECT s.roll_no, s.name, a.date, a.time, a.status, a.period 
    FROM students s
    LEFT JOIN attendance a ON s.id = a.student_id AND a.date = %s AND a.period = %s
    """
        params.insert(1, period_filter) 
    
    final_query = base_query + where_clause
    
    df = pd.read_sql(final_query, conn, params=tuple(params))
    conn.close()
    
    df['status'] = df['status'].fillna('Absent')
    df['date'] = df['date'].fillna(date_filter)

    def format_time(t):
        if pd.isnull(t):
            return "-"
        if isinstance(t, pd.Timedelta):
            seconds = t.total_seconds()
            h = int(seconds // 3600)
            m = int((seconds % 3600) // 60)
            s = int(seconds % 60)
            return f"{h:02}:{m:02}:{s:02}"
        return str(t)

    df['time'] = df['time'].apply(format_time)
    
    report_dir = 'reports'
    os.makedirs(report_dir, exist_ok=True)
    
    filename = f"attendance_report_{class_filter['dept']}_{class_filter['section']}_{date_filter}"
    if period_filter:
        filename += f"_{period_filter}"
    filename += ".xlsx"
    
    output_file = os.path.join(report_dir, filename)
    
    df.to_excel(output_file, index=False)
    return output_file
