from flask import Blueprint, render_template, request, redirect, url_for, session, flash
from database.connection import get_db_connection
from config import Config
from services.notify import process_daily_notifications
import datetime

admin_bp = Blueprint('admin', __name__)

def get_db():
    return get_db_connection(Config.MYSQL_DB)

@admin_bp.route('/login/admin', methods=['POST'])
def login_admin():
    username = request.form['username']
    password = request.form['password']
    
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM admin WHERE username=%s AND password=%s", (username, password))
    admin = cursor.fetchone()
    conn.close()
    
    if admin:
        session['user_id'] = admin['id']
        session['role'] = 'admin'
        return redirect(url_for('admin.admin_dashboard'))
    flash('Invalid Admin Credentials')
    return redirect(url_for('main.home'))

@admin_bp.route('/admin/dashboard')
def admin_dashboard():
    if session.get('role') != 'admin':
        return redirect(url_for('main.home'))
        
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Fetch all data for tabs
    cursor.execute("SELECT * FROM faculty")
    faculties = cursor.fetchall()
    
    cursor.execute("SELECT * FROM class_sections ORDER BY year, dept, section")
    raw_classes = cursor.fetchall()
    
    # Process into Hierarchy
    classes = {}
    for r in raw_classes:
        y = r['year']
        d = r['dept']
        if y not in classes: classes[y] = {}
        if d not in classes[y]: classes[y][d] = []
        classes[y][d].append({'section': r['section'], 'id': r['id']})

    cursor.execute("SELECT * FROM academic_calendar ORDER BY date")
    calendar_events = cursor.fetchall()

    cursor.execute("SELECT * FROM timetable ORDER BY FIELD(day_of_week, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'), start_time")
    timetable = cursor.fetchall()

    # Data for Class Grid (If Class Selected)
    selected_class_id = request.args.get('class_id')
    class_subjects = {}
    if selected_class_id:
        cursor.execute("SELECT * FROM class_subjects WHERE class_id=%s", (selected_class_id,))
        rows = cursor.fetchall()
        for r in rows:
            class_subjects[(r['day_of_week'], r['period_num'])] = r['subject']
            
    # Get Unique Periods for Grid Headers (Formatted 12H)
    cursor.execute("SELECT DISTINCT period_num, start_time, end_time, type FROM timetable WHERE day_of_week='Monday' ORDER BY period_num")
    raw_periods = cursor.fetchall()
    
    grid_periods = []
    
    def format_12h(td_or_time):
        total_seconds = 0
        if hasattr(td_or_time, 'total_seconds'):
            total_seconds = int(td_or_time.total_seconds())
        else:
            h, m, s = map(int, str(td_or_time).split(':'))
            total_seconds = h*3600 + m*60
            
        h = total_seconds // 3600
        m = (total_seconds % 3600) // 60
        
        ampm = 'AM'
        if h >= 12:
            ampm = 'PM'
            if h > 12: h -= 12
        if h == 0: h = 12
        
        return f"{h}:{m:02d} {ampm}"

    for p in raw_periods:
        p_label = f"Period {p['period_num']}"
        if p['type'] == 'Lunch': p_label = "LUNCH"
        t_str = f"{format_12h(p['start_time'])} - {format_12h(p['end_time'])}"
        grid_periods.append({
            'period_num': p['period_num'],
            'label': p_label,
            'time_range': t_str
        })

    conn.close()
    
    return render_template('admin_dashboard.html', 
                         faculties=faculties, 
                         classes=classes, 
                         calendar_events=calendar_events, 
                         timetable=timetable,
                         selected_class_id=selected_class_id,
                         class_subjects=class_subjects,
                         grid_periods=grid_periods)

@admin_bp.route('/admin/add_faculty', methods=['POST'])
def add_faculty():
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    name = request.form['name']
    email = request.form['email']
    password = request.form['password']
    
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("INSERT INTO faculty (name, email, password) VALUES (%s, %s, %s)", (name, email, password))
        conn.commit()
        flash('Faculty Added')
    except Exception as e:
        flash(f'Error: {e}')
    conn.close()
    return redirect(url_for('admin.admin_dashboard'))

@admin_bp.route('/admin/delete_faculty/<int:id>', methods=['POST'])
def delete_faculty(id):
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM faculty WHERE id=%s", (id,))
    conn.commit()
    conn.close()
    flash('Faculty Deleted')
    return redirect(url_for('admin.admin_dashboard'))

@admin_bp.route('/admin/add_class', methods=['POST'])
def add_class():
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    year = request.form['year']
    dept = request.form['dept']
    section = request.form['section']
    
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("INSERT INTO class_sections (year, dept, section) VALUES (%s, %s, %s)", (year, dept, section))
        conn.commit()
        flash(f'Class {year}-{dept}-{section} Added')
    except:
        flash(f'Error: Class likely exists.')
    conn.close()
    return redirect(url_for('admin.admin_dashboard'))

@admin_bp.route('/admin/delete_class/<int:id>', methods=['POST'])
def delete_class(id):
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM class_sections WHERE id=%s", (id,))
    conn.commit()
    conn.close()
    flash('Class Removed')
    return redirect(url_for('admin.admin_dashboard'))

@admin_bp.route('/admin/seed_classes')
def seed_classes():
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    
    depts = ['CSE', 'ECE', 'EEE', 'IT']
    sections = ['A', 'B', 'C', 'D']
    years = [1, 2, 3, 4]
    
    conn = get_db()
    cursor = conn.cursor()
    count = 0
    for y in years:
        for d in depts:
            for s in sections:
                try:
                    cursor.execute("INSERT INTO class_sections (year, dept, section) VALUES (%s, %s, %s)", (y, d, s))
                    count += 1
                except:
                    pass 
    conn.commit()
    conn.close()
    flash(f'{count} Standard Classes Added!')
    return redirect(url_for('admin.admin_dashboard'))

@admin_bp.route('/admin/add_calendar_event', methods=['POST'])
def add_calendar_event():
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    date = request.form['date']
    day_type = request.form['day_type']
    description = request.form['description']
    
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("REPLACE INTO academic_calendar (date, day_type, description) VALUES (%s, %s, %s)", (date, day_type, description))
        conn.commit()
        flash('Event Saved')
    except Exception as e:
        flash(f'Error: {e}')
    conn.close()
    return redirect(url_for('admin.admin_dashboard'))

@admin_bp.route('/admin/delete_event/<string:date>', methods=['POST'])
def delete_event(date):
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM academic_calendar WHERE date=%s", (date,))
    conn.commit()
    conn.close()
    flash('Event Deleted')
    return redirect(url_for('admin.admin_dashboard'))

@admin_bp.route('/admin/generate_bell_schedule', methods=['POST'])
def generate_bell_schedule():
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    
    start_str = request.form['start_time']
    end_str = request.form['end_time']
    duration = int(request.form['duration'])
    lunch_start_str = request.form['lunch_start']
    lunch_end_str = request.form['lunch_end']
    
    import datetime
    
    def parse_time(t_str):
        h, m = map(int, t_str.split(':'))
        return datetime.timedelta(hours=h, minutes=m)
        
    def format_time(td):
        total_seconds = int(td.total_seconds())
        h = total_seconds // 3600
        m = (total_seconds % 3600) // 60
        return f"{h:02}:{m:02}:00"

    t_start = parse_time(start_str)
    t_end = parse_time(end_str)
    t_lunch_start = parse_time(lunch_start_str)
    t_lunch_end = parse_time(lunch_end_str)
    t_dur = datetime.timedelta(minutes=duration)
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM timetable")
    
    days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    
    slots = []
    current = t_start
    period_num = 1
    
    # Morning
    while current + t_dur <= t_lunch_start + datetime.timedelta(minutes=5):
        slots.append({'num': period_num, 'start': format_time(current), 'end': format_time(current+t_dur), 'type': 'Class'})
        current += t_dur
        period_num += 1
        
    # Lunch
    slots.append({'num': period_num, 'start': format_time(t_lunch_start), 'end': format_time(t_lunch_end), 'type': 'Lunch'})
    period_num += 1
    current = t_lunch_end
    
    # Afternoon
    while current + t_dur <= t_end + datetime.timedelta(minutes=5):
        slots.append({'num': period_num, 'start': format_time(current), 'end': format_time(current+t_dur), 'type': 'Class'})
        current += t_dur
        period_num += 1
        
    for day in days:
        for s in slots:
            cursor.execute("""
                INSERT INTO timetable (day_of_week, period_num, start_time, end_time, type)
                VALUES (%s, %s, %s, %s, %s)
            """, (day, s['num'], s['start'], s['end'], s['type']))
            
    conn.commit()
    conn.close()
    flash(f'Generated {len(slots)} periods per day for Mon-Sat')
    return redirect(url_for('admin.admin_dashboard'))

@admin_bp.route('/admin/send_daily_alerts', methods=['POST'])
def send_daily_alerts():
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    count = process_daily_notifications()
    if count > 0:
        flash(f'Successfully sent {count} Absent/Bunking alerts to parents.')
    else:
        flash('No alerts sent (All present or No Schedule today).')
    return redirect(url_for('admin.admin_dashboard'))

@admin_bp.route('/admin/save_class_timetable', methods=['POST'])
def save_class_timetable():
    if session.get('role') != 'admin': return redirect(url_for('main.home'))
    
    class_id = request.form['class_id']
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM class_subjects WHERE class_id=%s", (class_id,))
    
    for key, value in request.form.items():
        if key.startswith('subject_') and value.strip():
            parts = key.split('_')
            if len(parts) == 3:
                day = parts[1]
                period = parts[2]
                subject = value.strip()
                cursor.execute("INSERT INTO class_subjects (class_id, day_of_week, period_num, subject) VALUES (%s, %s, %s, %s)", (class_id, day, period, subject))
                
    conn.commit()
    conn.close()
    flash('Class Timetable Saved')
    return redirect(url_for('admin.admin_dashboard') + "?tab=timetable&class_id=" + class_id)
