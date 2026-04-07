from flask import Blueprint, jsonify, request, session, send_file
from database.connection import get_db_connection
from config import Config
from services.common import serialize_encoding
from services.notify import process_daily_notifications
import datetime
import os
import base64

api_bp = Blueprint('api', __name__)

# 4. Reports (Updated)
from services.report import generate_excel_report

@api_bp.route('/api/export/download')
def export_attendance_download():
    # Auth Check (Admin or Faculty)
    # if 'user_id' not in session: 
    #     return jsonify({'error': 'Unauthorized'}), 401

    # Get Query Params
    year = request.args.get('year')
    dept = request.args.get('dept')
    section = request.args.get('section')
    date_filter = request.args.get('date') or datetime.date.today().strftime('%Y-%m-%d')
    
    if not (year and dept and section):
        return jsonify({'error': 'Missing class context (year, dept, section)'}), 400

    ctx = {'year': year, 'dept': dept, 'section': section}
    
    try:
        filepath = generate_excel_report(ctx, date_filter)
        if filepath and os.path.exists(filepath):
            return send_file(filepath, as_attachment=True, download_name=os.path.basename(filepath))
        else:
            return jsonify({'error': 'Report generation failed or no data'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def get_db():
    return get_db_connection(Config.MYSQL_DB)

@api_bp.route('/api/login', methods=['POST'])
def login():
    data = request.json
    role = data.get('role')
    email_id = data.get('email')
    password = data.get('password')
    
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    user = None
    
    if role == 'admin':
        # Simple check for admin or DB check if admin table exists
        # Assuming single admin for now or check 'admin' table
        if email_id == 'admin' and password == 'admin123':
            user = {'id': 1, 'name': 'Administrator', 'role': 'admin'}
        else:
            # check db if exists
            try:
                cursor.execute("SELECT * FROM admin WHERE username=%s AND password=%s", (email_id, password))
                user = cursor.fetchone()
            except:
                pass
                
    elif role == 'faculty':
        cursor.execute("SELECT * FROM faculty WHERE email=%s AND password=%s", (email_id, password))
        user = cursor.fetchone()
        
    elif role == 'student':
        # Student login by Roll No usually, but frontend says Email/ID
        # Let's try matching roll_no OR parent_email
        cursor.execute("SELECT * FROM students WHERE (roll_no=%s OR parent_email=%s) AND password=%s", 
                       (email_id, email_id, password))
        user = cursor.fetchone()
        
    conn.close()
    
    if user:
        # Set Session (Critical for Export/Legacy features)
        session['user_id'] = user.get('id')
        session['role'] = role
        session['name'] = user.get('name') or user.get('username')
        if role == 'faculty': session['faculty_name'] = user.get('name')

        # Return user info (exclude password)
        user_data = {
            'id': user.get('id'),
            'name': user.get('name') or user.get('username'),
            'role': role,
            'email': user.get('email') or user.get('parent_email')
        }
        return jsonify({'success': True, 'user': user_data})
    else:
        return jsonify({'success': False, 'message': 'Invalid Credentials'}), 401

@api_bp.route('/api/stats/admin')
def admin_stats():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    today = datetime.date.today().strftime('%Y-%m-%d')
    
    # Combined single query for top metrics
    cursor.execute("""
        SELECT 
            (SELECT COUNT(*) FROM students) as total_students,
            (SELECT COUNT(*) FROM faculty) as total_faculty,
            (SELECT COUNT(DISTINCT student_id) FROM attendance WHERE date = %s) as present_today
    """, (today,))
    
    stats = cursor.fetchone()
    total_students = stats['total_students']
    total_faculty = stats['total_faculty']
    present_today = stats['present_today']
    
    attendance_rate = 0
    if total_students > 0:
        attendance_rate = round((present_today / total_students) * 100, 1)
        
    # 4. Recent Activity
    cursor.execute("""
        SELECT a.student_id, s.name, a.time, a.period, s.year, s.dept, s.section
        FROM attendance a
        JOIN students s ON a.student_id = s.id
        WHERE a.date = %s
        ORDER BY a.time DESC
        LIMIT 5
    """, (today,))
    recent_activity = cursor.fetchall()
    
    # Format time for JSON
    for act in recent_activity:
        if isinstance(act['time'], datetime.timedelta):
            total_seconds = int(act['time'].total_seconds())
            h = total_seconds // 3600
            m = (total_seconds % 3600) // 60
            ampm = 'AM' if h < 12 else 'PM'
            h = h % 12
            if h == 0: h = 12
            act['time'] = f"{h}:{m:02d} {ampm}"
        elif isinstance(act['time'], datetime.time):
            act['time'] = act['time'].strftime('%I:%M %p')

    conn.close()
    
    return jsonify({
        'total_students': total_students,
        'active_faculty': total_faculty,
        'attendance_rate': attendance_rate,
        'system_uptime': '99.9%', # Placeholder
        'recent_activity': recent_activity
    })

@api_bp.route('/api/stats/student/<int:student_id>')
def student_stats(student_id):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Optimize: Get student info and total attendance days, plus class_id
    cursor.execute("""
        SELECT s.*, 
               (SELECT COUNT(*) FROM attendance WHERE student_id = s.id AND status = 'Present') as total_days,
               c.id as class_id
        FROM students s 
        LEFT JOIN class_sections c ON s.year=c.year AND s.dept=c.dept AND s.section=c.section
        WHERE s.id = %s
    """, (student_id,))
    
    student = cursor.fetchone()
    
    if not student:
        conn.close()
        return jsonify({'error': 'Student not found'}), 404
        
    total_days = student['total_days']
    
    # Get classes missed (assuming total possible classes - attended)
    # For demo, we'll use a simple calculation
    classes_missed = max(0, 20 - total_days)  # Assuming 20 total classes
    
    attendance_percentage = 0
    if total_days > 0:
        attendance_percentage = round((total_days / 20) * 100, 1)
    
    # Dynamically fetch today's real schedule
    today_classes = []
    if student['class_id']:
        today_name = datetime.date.today().strftime('%A')
        cursor.execute("""
            SELECT t.start_time, t.end_time, t.type, cs.subject
            FROM timetable t
            LEFT JOIN class_subjects cs ON t.day_of_week = cs.day_of_week 
                 AND t.period_num = cs.period_num 
                 AND cs.class_id = %s
            WHERE t.day_of_week = %s
            ORDER BY t.period_num
        """, (student['class_id'], today_name))
        
        now_time = datetime.datetime.now().time()
        now_sec = now_time.hour * 3600 + now_time.minute * 60 + now_time.second
        
        raw_schedule = cursor.fetchall()
        for s in raw_schedule:
            # Format time
            start_sec = 0
            if hasattr(s['start_time'], 'total_seconds'):
                start_sec = int(s['start_time'].total_seconds())
            else:
                h,m,sc = map(int, str(s['start_time']).split(':'))
                start_sec = h*3600 + m*60
                
            end_sec = 0
            if hasattr(s['end_time'], 'total_seconds'):
                end_sec = int(s['end_time'].total_seconds())
            else:
                h,m,sc = map(int, str(s['end_time']).split(':'))
                end_sec = h*3600 + m*60
                
            h = start_sec // 3600
            m = (start_sec % 3600) // 60
            ampm = 'AM' if h < 12 else 'PM'
            if h > 12: h -= 12
            if h == 0: h = 12
            start_str = f"{h}:{m:02d} {ampm}"
            
            subject = s['subject']
            if s['type'] == 'Lunch':
                subject = 'Lunch Break'
            elif not subject:
                subject = 'Free Period'
                
            # Determine Status
            status = 'Upcoming'
            if subject == 'Free Period':
                status = 'Free'
            elif now_sec > end_sec:
                status = 'Finished'
            elif start_sec <= now_sec <= end_sec:
                status = 'Active'
                
            today_classes.append({
                'time': start_str,
                'subject': subject,
                'room': f"{student['year']}-{student['dept']}-{student['section']}",
                'status': status
            })
    # Fetch last marked attendance
    cursor.execute("""
        SELECT time, date 
        FROM attendance 
        WHERE student_id = %s AND status = 'Present'
        ORDER BY date DESC, time DESC 
        LIMIT 1
    """, (student_id,))
    last_act = cursor.fetchone()
    
    last_marked = "No records found"
    last_marked_date = ""
    if last_act:
        t = last_act['time']
        d = last_act['date']
        
        if isinstance(d, datetime.date):
            if d == datetime.date.today():
                last_marked_date = "Recorded Today"
            elif d == datetime.date.today() - datetime.timedelta(days=1):
                last_marked_date = "Recorded Yesterday"
            else:
                last_marked_date = d.strftime('%b %d, %Y')
        else:
            last_marked_date = str(d)
        if isinstance(t, datetime.timedelta):
            ts = int(t.total_seconds())
            h, m = ts // 3600, (ts % 3600) // 60
            ampm = "AM" if h < 12 else "PM"
            h_disp = h % 12
            if h_disp == 0: h_disp = 12
            time_str = f"{h_disp}:{m:02d} {ampm}"
        elif isinstance(t, datetime.time):
            time_str = t.strftime('%I:%M %p')
        else:
            parts = str(t).split(':')
            if len(parts) >= 2:
                try:
                    h = int(parts[0])
                    m = int(parts[1])
                    ampm = "AM" if h < 12 else "PM"
                    h_disp = h % 12
                    if h_disp == 0: h_disp = 12
                    time_str = f"{h_disp}:{m:02d} {ampm}"
                except:
                    time_str = str(t)
            else:
                time_str = str(t)
                
        last_marked = f"Marked present at {time_str}"

    conn.close()
    
    return jsonify({
        'student_name': student['name'],
        'roll_no': student['roll_no'],
        'year': student['year'],
        'dept': student['dept'],
        'section': student['section'],
        'overall_attendance': attendance_percentage,
        'classes_missed': classes_missed,
        'total_days': total_days,
        'last_marked': last_marked,
        'last_marked_date': last_marked_date,
        'today_schedule': today_classes
    })

@api_bp.route('/api/student/<int:student_id>/attendance/calendar')
def student_attendance_calendar(student_id):
    import datetime
    month = request.args.get('month', type=int)
    year = request.args.get('year', type=int)
    
    if not month or not year:
        now = datetime.datetime.now()
        month = now.month
        year = now.year
        
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # We want attendance status for every day marked. 
    # If the student has at least one 'Present' record for a day, that day is 'Present'. 
    # Otherwise, if they only have 'Absent' records for that day, it's 'Absent'.
    cursor.execute("""
        SELECT date, status
        FROM attendance
        WHERE student_id = %s AND MONTH(date) = %s AND YEAR(date) = %s
    """, (student_id, month, year))
    
    records = cursor.fetchall()
    conn.close()
    
    calendar_data = {}
    for r in records:
        if not r['date']: continue
        d_str = r['date'].strftime('%Y-%m-%d')
        
        status = r['status']
        if d_str not in calendar_data:
            calendar_data[d_str] = status
        elif status == 'Present':
            calendar_data[d_str] = 'Present'
            
    return jsonify(calendar_data)

@api_bp.route('/api/student/<int:student_id>/timetable')
def full_student_timetable(student_id):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Get class ID
    cursor.execute("""
        SELECT c.id as class_id
        FROM students s 
        LEFT JOIN class_sections c ON s.year=c.year AND s.dept=c.dept AND s.section=c.section
        WHERE s.id = %s
    """, (student_id,))
    res = cursor.fetchone()
    if not res or not res['class_id']:
        conn.close()
        return jsonify([])
        
    class_id = res['class_id']
    
    # Fetch grid structure
    cursor.execute("SELECT DISTINCT period_num, start_time, end_time, type FROM timetable WHERE day_of_week='Monday' ORDER BY period_num")
    periods = cursor.fetchall()
    
    # Fetch all subjects
    cursor.execute("SELECT day_of_week, period_num, subject FROM class_subjects WHERE class_id = %s", (class_id,))
    subjects_raw = cursor.fetchall()
    conn.close()
    
    # Map subjects to easy dict: structure[(day_of_week, period_num)] = subject
    subj_map = {(row['day_of_week'], row['period_num']): row['subject'] for row in subjects_raw}
    
    days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    
    # helper for time formatting
    def format_td(td):
        total_seconds = int(td.total_seconds()) if hasattr(td, 'total_seconds') else sum(x * int(t) for x, t in zip([3600, 60, 1], str(td).split(":")))
        h = total_seconds // 3600
        m = (total_seconds % 3600) // 60
        ampm = 'AM' if h < 12 else 'PM'
        h = h % 12
        if h == 0: h = 12
        return f"{h}:{m:02d} {ampm}"
        
    result = []
    for day in days:
        day_schedule = []
        for p in periods:
            subj = subj_map.get((day, p['period_num']), "")
            if p['type'] == 'Lunch':
                subj = "LUNCH BREAK"
            elif not subj:
                subj = "-"
            
            day_schedule.append({
                'period': p['period_num'],
                'time': f"{format_td(p['start_time'])} - {format_td(p['end_time'])}",
                'type': p['type'],
                'subject': subj
            })
        result.append({
            'day': day,
            'schedule': day_schedule
        })
        
    return jsonify({
        'structure': [{'num': p['period_num'], 'time': f"{format_td(p['start_time'])} - {format_td(p['end_time'])}", 'type': p['type']} for p in periods],
        'weekly': result
    })

@api_bp.route('/api/stats/faculty/<int:faculty_id>')
def faculty_stats(faculty_id):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Optimize: Combine faculty fetch and total students count
    cursor.execute("""
        SELECT f.*, 
               (SELECT COUNT(*) FROM students) as total_students
        FROM faculty f WHERE f.id = %s
    """, (faculty_id,))
    faculty = cursor.fetchone()
    
    if not faculty:
        conn.close()
        return jsonify({'error': 'Faculty not found'}), 404
        
    total_students = faculty['total_students']
    
    # Today's classes (demo data for now)
    today = datetime.date.today().strftime('%Y-%m-%d')
    today_classes = [
        {
            'time': '09:00 - 10:00',
            'subject': 'Compiler Design',
            'section': '4-CSE-D',
            'status': 'Upcoming',
            'students': '-'
        }
    ]
    
    # Fetch Live Recent Activity
    cursor.execute("""
        SELECT a.time, s.name, a.period 
        FROM attendance a
        JOIN students s ON a.student_id = s.id
        WHERE a.date = %s AND a.status = 'Present'
        ORDER BY a.time DESC 
        LIMIT 10
    """, (today,))
    
    recent_raw = cursor.fetchall()
    recent_activity = []
    for r in recent_raw:
        # format time
        t_sec = int(r['time'].total_seconds()) if hasattr(r['time'], 'total_seconds') else sum(x * int(t) for x, t in zip([3600, 60, 1], str(r['time']).split(":")))
        h, m = t_sec // 3600, (t_sec % 3600) // 60
        ampm = 'AM' if h < 12 else 'PM'
        h = h % 12
        if h == 0: h = 12
        time_str = f"{h}:{m:02d} {ampm}"
        
        recent_activity.append({
            'message': f"{r['name']} marked present",
            'time': time_str,
            'period': r['period'] or "Unknown Period"
        })
    
    conn.close()
    
    return jsonify({
        'faculty_name': faculty['name'],
        'total_students': total_students,
        'classes_today': len(today_classes),
        'attendance_marked': 92,
        'recent_events_count': len(recent_activity),
        'today_classes': today_classes,
        'recent_activity': recent_activity
    })

@api_bp.route('/api/stats/class/analytics')
def class_analytics():
    year = request.args.get('year')
    dept = request.args.get('dept')
    section = request.args.get('section')
    days = int(request.args.get('days', 7))

    if not (year and dept and section):
        return jsonify([])

    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    # Total students in class
    cursor.execute("SELECT COUNT(*) as total FROM students WHERE year=%s AND dept=%s AND section=%s", (year, dept, section))
    res = cursor.fetchone()
    total_students = res['total'] if res else 0
    
    if total_students == 0:
        conn.close()
        return jsonify([])

    # Count Present per date
    cursor.execute("""
        SELECT a.date, COUNT(DISTINCT a.student_id) as present_count
        FROM attendance a
        JOIN students s ON a.student_id = s.id
        WHERE s.year=%s AND s.dept=%s AND s.section=%s
        AND a.date >= DATE_SUB(CURDATE(), INTERVAL %s DAY)
        AND a.status = 'Present'
        GROUP BY a.date
        ORDER BY a.date ASC
    """, (year, dept, section, days))
    
    daily_stats = cursor.fetchall()
    conn.close()
    
    analytics_data = []
    today = datetime.date.today()
    for i in range(days-1, -1, -1):
        d = today - datetime.timedelta(days=i)
        d_str = d.strftime('%Y-%m-%d')
        
        present_count = 0
        for stat in daily_stats:
            if str(stat['date']) == d_str:
                present_count = stat['present_count']
                break
                
        rate = round((present_count / total_students) * 100)
        analytics_data.append({
            'date': d.strftime('%b %d'),
            'attendance': rate
        })
        
    return jsonify(analytics_data)

@api_bp.route('/api/class-hierarchy')
def class_hierarchy():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT year, dept, section FROM class_sections")
    classes = cursor.fetchall()
    conn.close()

    # Build hierarchy: Year -> Dept -> [Sections]
    hierarchy = {}
    for c in classes:
        y = str(c['year'])
        d = c['dept']
        s = c['section']
        
        if y not in hierarchy:
            hierarchy[y] = {}
        if d not in hierarchy[y]:
            hierarchy[y][d] = []
        if s not in hierarchy[y][d]:
            hierarchy[y][d].append(s)
            
    return jsonify(hierarchy)

# --- Student Management APIs ---

@api_bp.route('/api/students', methods=['GET'])
def get_students():
    year = request.args.get('year')
    dept = request.args.get('dept')
    section = request.args.get('section')
    
    if not (year and dept and section):
        return jsonify([])
        
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM students WHERE year=%s AND dept=%s AND section=%s ORDER BY id ASC", 
                   (year, dept, section))
    students = cursor.fetchall()
    conn.close()
    return jsonify(students)

@api_bp.route('/api/students', methods=['POST'])
def add_student_api():
    try:
        data = request.form
        name = data.get('name')
        roll_no = data.get('roll_no')
        parent_email = data.get('parent_email')
        year = data.get('year')
        dept = data.get('dept')
        section = data.get('section')
        password = roll_no
        
        img_path = None
        
        # Handle Photo
        if 'photo' in request.files:
            file = request.files['photo']
            filename = f"{roll_no}_{file.filename}"
            img_path = os.path.join(Config.UPLOAD_FOLDER, filename)
            file.save(img_path)
        elif 'webcam_image' in data:
            img_str = data['webcam_image']
            if ',' in img_str:
                img_str = img_str.split(',')[1]
            img_data = base64.b64decode(img_str)
            filename = f"{roll_no}_webcam.png"
            img_path = os.path.join(Config.UPLOAD_FOLDER, filename)
            with open(img_path, "wb") as f:
                f.write(img_data)
        
        if not img_path:
            return jsonify({'error': 'No photo provided'}), 400
            
        # Face Encoding
        from services.face_engine import get_face_embedding_opencv
        embedding = get_face_embedding_opencv(img_path)
        
        if embedding is None:
            if os.path.exists(img_path): os.remove(img_path)
            return jsonify({'error': 'No face detected'}), 400
            
        encoding_str = serialize_encoding(embedding)
        
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO students (roll_no, name, year, dept, section, parent_email, password, face_encoding)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (roll_no, name, year, dept, section, parent_email, password, encoding_str))
        conn.commit()
        conn.close()
        
        if os.path.exists(img_path): os.remove(img_path)
        
        return jsonify({'message': 'Student added successfully'})
        
    except Exception as e:
        if 'img_path' in locals() and img_path and os.path.exists(img_path):
            os.remove(img_path)
        return jsonify({'error': str(e)}), 500

@api_bp.route('/api/students/<int:id>', methods=['PUT'])
def update_student_api(id):
    try:
        data = request.json 
        name = data.get('name')
        roll_no = data.get('roll_no')
        parent_email = data.get('parent_email')
        
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("UPDATE students SET name=%s, roll_no=%s, parent_email=%s WHERE id=%s",
                       (name, roll_no, parent_email, id))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Student updated successfully'})
    except Exception as e:
        print(f"Error updating student: {e}")
        return jsonify({'error': str(e)}), 500

@api_bp.route('/api/students/<int:id>', methods=['DELETE'])
def delete_student_api(id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM students WHERE id=%s", (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Student deleted'})

# --- Attendance APIs ---

@api_bp.route('/api/attendance', methods=['GET'])
def get_attendance_list():
    year = request.args.get('year')
    dept = request.args.get('dept')
    section = request.args.get('section')
    date_str = request.args.get('date', datetime.date.today().strftime('%Y-%m-%d'))
    
    conn = get_db()
    if not conn:
        return jsonify({'error': 'Database connect failed (Pool exhausted?)'}), 500
        
    try:
        cursor = conn.cursor(dictionary=True)
        
        # Get all students
        cursor.execute("SELECT id, name, roll_no FROM students WHERE year=%s AND dept=%s AND section=%s", 
                       (year, dept, section))
        students = cursor.fetchall()
        
        target_period = request.args.get('period')
        
        # Get attendance
        query = "SELECT student_id, status FROM attendance WHERE date=%s"
        params = [date_str]
        
        if target_period and target_period not in ['null', 'undefined', '']:
            query += " AND period=%s"
            params.append(target_period)
            
        cursor.execute(query, tuple(params))
        attendance_map = {row['student_id']: row['status'] for row in cursor.fetchall()}
    finally:
        conn.close()
    
    result = []
    for s in students:
        result.append({
            'id': s['id'],
            'name': s['name'],
            'roll_no': s['roll_no'],
            'status': attendance_map.get(s['id'], 'Absent')  # Default to Absent
        })
        
    return jsonify(result)

@api_bp.route('/api/attendance/mark', methods=['POST'])
def mark_attendance_api():
    data = request.json
    student_id = data.get('student_id')
    status = data.get('status')
    date_today = datetime.date.today().strftime('%Y-%m-%d')
    time_now = datetime.datetime.now().strftime('%H:%M:%S')
    
    conn = get_db()
    if not conn:
        return jsonify({'error': 'DB connect failed'}), 500
        
    try:
        cursor = conn.cursor(dictionary=True)
        
        today_day = datetime.datetime.now().strftime('%A')
        
        # Identify Current Period
        # Fetch timetable for today
        cursor.execute("SELECT period_num, start_time, end_time FROM timetable WHERE day_of_week=%s AND type='Class'", (today_day,))
        periods = cursor.fetchall()
        
        active_period = 'General'
        now_time_obj = datetime.datetime.now().time()
        
        target_period_str = data.get('period')
        if target_period_str and target_period_str != 'undefined':
            active_period = target_period_str
        else:
            for p in periods:
                # Convert timedelta to time if needed
                s_time = (datetime.datetime.min + p['start_time']).time() if isinstance(p['start_time'], datetime.timedelta) else p['start_time']
                e_time = (datetime.datetime.min + p['end_time']).time() if isinstance(p['end_time'], datetime.timedelta) else p['end_time']
                
                if s_time <= now_time_obj <= e_time:
                    active_period = f"Period {p['period_num']}"
                    break
                
        cursor.execute("DELETE FROM attendance WHERE student_id=%s AND date=%s AND period=%s", (student_id, date_today, active_period))
        
        # Hard-stamp the manual override into the database unconditionally 
        # so it acts as an immovable blockade against the camera AI system
        cursor.execute("INSERT INTO attendance (student_id, date, time, status, period) VALUES (%s, %s, %s, %s, %s)",
                       (student_id, date_today, time_now, status, active_period)) 
                           
        conn.commit()
    finally:
        conn.close()
    
    return jsonify({'message': f'Attendance updated for {active_period}'})

@api_bp.route('/api/export/attendance')
def export_attendance_api():
    # Reuse existing export logic or simple simplified CSV
    # For now, return a placeholder or link to existing report service
    return jsonify({'url': '/faculty/report'}) # Use existing route for download

# --- Admin Management APIs ---

# 1. Faculty Management
@api_bp.route('/api/admin/faculty', methods=['GET'])
def get_all_faculty():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM faculty ORDER BY id DESC")
    faculties = cursor.fetchall()
    conn.close()
    return jsonify(faculties)

@api_bp.route('/api/admin/faculty', methods=['POST'])
def create_faculty():
    data = request.json
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("INSERT INTO faculty (name, email, password) VALUES (%s, %s, %s)", 
                       (data['name'], data['email'], data['password']))
        conn.commit()
        return jsonify({'message': 'Faculty added'})
    except Exception as e:
        return jsonify({'error': str(e)}), 400
    finally:
        conn.close()

@api_bp.route('/api/admin/faculty/<int:id>', methods=['PUT'])
def update_faculty_api(id):
    data = request.json
    conn = get_db()
    cursor = conn.cursor()
    try:
        if data.get('password'):
            cursor.execute("UPDATE faculty SET name=%s, email=%s, password=%s WHERE id=%s", 
                           (data['name'], data['email'], data['password'], id))
        else:
            cursor.execute("UPDATE faculty SET name=%s, email=%s WHERE id=%s", 
                           (data['name'], data['email'], id))
        conn.commit()
        return jsonify({'message': 'Faculty updated'})
    except Exception as e:
        return jsonify({'error': str(e)}), 400
    finally:
        conn.close()

@api_bp.route('/api/admin/faculty/<int:id>', methods=['DELETE'])
def delete_faculty_api(id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM faculty WHERE id=%s", (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Faculty deleted'})

# 2. Class Sections Management
@api_bp.route('/api/admin/classes', methods=['GET'])
def get_all_classes():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM class_sections ORDER BY year, dept, section")
    classes = cursor.fetchall()
    conn.close()
    return jsonify(classes)

@api_bp.route('/api/admin/classes', methods=['POST'])
def create_class():
    data = request.json
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("INSERT INTO class_sections (year, dept, section) VALUES (%s, %s, %s)", 
                       (data['year'], data['dept'], data['section']))
        conn.commit()
        return jsonify({'message': 'Class added'})
    except Exception as e:
        return jsonify({'error': 'Class likely exists'}), 400
    finally:
        conn.close()

@api_bp.route('/api/admin/classes/<int:id>', methods=['DELETE'])
def delete_class_api(id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM class_sections WHERE id=%s", (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Class deleted'})

@api_bp.route('/api/admin/classes/seed', methods=['POST'])
def seed_classes_api():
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
    return jsonify({'message': f'{count} standard classes added'})

# 3. Academic Calendar Management
@api_bp.route('/api/admin/calendar', methods=['GET'])
def get_calendar_events():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM academic_calendar ORDER BY date")
    events = cursor.fetchall()
    # Serialize date objects
    for e in events:
        if isinstance(e['date'], datetime.date):
            e['date'] = e['date'].strftime('%Y-%m-%d')
    conn.close()
    return jsonify(events)

@api_bp.route('/api/admin/calendar', methods=['POST'])
def add_calendar_event():
    data = request.json
    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("REPLACE INTO academic_calendar (date, day_type, description) VALUES (%s, %s, %s)", 
                       (data['date'], data['day_type'], data['description']))
        conn.commit()
        return jsonify({'message': 'Event saved'})
    except Exception as e:
        return jsonify({'error': str(e)}), 400
    finally:
        conn.close()

@api_bp.route('/api/admin/calendar/<string:date>', methods=['DELETE'])
def delete_event_api(date):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM academic_calendar WHERE date=%s", (date,))
    conn.commit()
    conn.close()
# 4. Timetable Management

@api_bp.route('/api/admin/timetable/generate', methods=['POST'])
def generate_timetable_api():
    data = request.json
    start_str = data['start_time']
    end_str = data['end_time']
    duration = int(data['duration'])
    lunch_start_str = data['lunch_start']
    lunch_end_str = data['lunch_end']
    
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
    
    # Clear cache so new times apply immediately
    from services.time_utils import clear_timetable_cache
    clear_timetable_cache()
    
    return jsonify({'message': f'Generated {len(slots)} periods per day'})

@api_bp.route('/api/admin/timetable/grid', methods=['GET'])
def get_timetable_grid():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    # Get Unique Periods for Grid Headers from Monday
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
        
        # Helper for raw string
        def format_raw(td):
             total_seconds = int(td.total_seconds()) if hasattr(td, 'total_seconds') else 0
             h = total_seconds // 3600
             m = (total_seconds % 3600) // 60
             return f"{h:02}:{m:02}"

        grid_periods.append({
            'period_num': p['period_num'],
            'label': p_label,
            'time_range': t_str,
            'start_raw': format_raw(p['start_time']),
            'end_raw': format_raw(p['end_time']),
            'type': p['type']
        })
        
    conn.close()
    return jsonify(grid_periods)

@api_bp.route('/api/admin/timetable/class', methods=['GET'])
def get_class_timetable():
    class_id = request.args.get('class_id')
    if not class_id: return jsonify([])
    
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM class_subjects WHERE class_id=%s", (class_id,))
    rows = cursor.fetchall()
    conn.close()
    return jsonify(rows)

@api_bp.route('/api/admin/timetable/class', methods=['POST'])
def save_class_timetable_api():
    data = request.json
    class_id = data.get('class_id')
    subjects = data.get('subjects') # List of {day, period, subject}
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM class_subjects WHERE class_id=%s", (class_id,))
    
    for item in subjects:
        if item['subject'].strip():
             cursor.execute("INSERT INTO class_subjects (class_id, day_of_week, period_num, subject) VALUES (%s, %s, %s, %s)", 
                            (class_id, item['day'], item['period'], item['subject']))
                
    conn.commit()
    conn.close()
    return jsonify({'message': 'Timetable saved'})

# 5. Alerts
@api_bp.route('/api/admin/alerts/daily', methods=['POST'])
def send_daily_alerts_api():
    try:
        count = process_daily_notifications()
        return jsonify({'message': f'Sent {count} alerts', 'count': count})
    except Exception as e:
        return jsonify({'error': str(e)}), 500
