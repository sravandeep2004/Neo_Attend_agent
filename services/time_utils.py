import datetime
import functools
from database.connection import get_db_connection
from config import Config

@functools.lru_cache(maxsize=7)
def _get_schedule_for_day(day_name):
    conn = get_db_connection(Config.MYSQL_DB)
    if not conn: return []
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM timetable WHERE day_of_week=%s ORDER BY period_num", (day_name,))
        return cursor.fetchall()
    finally:
        conn.close()

@functools.lru_cache(maxsize=7)
def _get_open_close_times(day_name):
    conn = get_db_connection(Config.MYSQL_DB)
    if not conn: return None
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT MIN(start_time) as open_time, MAX(end_time) as close_time 
            FROM timetable 
            WHERE day_of_week=%s AND type='Class'
        """, (day_name,))
        return cursor.fetchone()
    finally:
        conn.close()

def clear_timetable_cache():
    """Clear memory caches when timetable changes."""
    _get_schedule_for_day.cache_clear()
    _get_open_close_times.cache_clear()

def get_current_period():
    """Determines the current period based on global bell schedule"""
    now = datetime.datetime.now()
    day_name = now.strftime('%A')
    time_now = now.time() # HH:MM:SS
    
    slots = _get_schedule_for_day(day_name)
    if not slots: return "Manual"
    
    for s in slots:
        # s['start_time'] is likely timedelta in MySQL connector
        start_td = s['start_time']
        end_td = s['end_time']
        
        # Convert timedelta to time (assuming < 24h)
        def to_time(td):
            if hasattr(td, 'total_seconds'):
                total = int(td.total_seconds())
                h = total // 3600
                m = (total % 3600) // 60
                s = total % 60
                return datetime.time(h, m, s)
            # fallback if it's already string or time
            return str(td)
            
        st = to_time(start_td)
        et = to_time(end_td)
        
        if isinstance(st, datetime.time) and isinstance(et, datetime.time):
             if st <= time_now <= et:
                if s['type'] == 'Lunch':
                    return "Lunch"
                return f"Period {s['period_num']}"
            
    return "Free Period"

def is_college_open():
    """Checks if current time is within today's first and last scheduled period"""
    now = datetime.datetime.now()
    day_name = now.strftime('%A')
    time_now = now.time()
    
    result = _get_open_close_times(day_name)
    
    if not result or not result['open_time'] or not result['close_time']:
        return False # No classes today (e.g. Sunday)
        
    # Helper to convert timedelta/seconds to time
    def to_time_obj(val):
        if isinstance(val, (datetime.timedelta,)):
            seconds = int(val.total_seconds())
            h = seconds // 3600
            m = (seconds % 3600) // 60
            s = seconds % 60
            return datetime.time(h, m, s)
        return val # Assume already time object or compatible
        
    start_time = to_time_obj(result['open_time'])
    end_time = to_time_obj(result['close_time'])
    
    # Check if NOW is between Start and End
    if start_time <= time_now <= end_time:
        return True
        
    return False
