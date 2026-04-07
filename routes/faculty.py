from flask import Blueprint, render_template, request, redirect, url_for, session, flash, send_file
from database.connection import get_db_connection
from config import Config
from services.common import serialize_encoding
from services.report import generate_excel_report
import os
import datetime

faculty_bp = Blueprint('faculty', __name__)

def get_db():
    return get_db_connection(Config.MYSQL_DB)

@faculty_bp.route('/login/faculty', methods=['POST'])
def login_faculty():
    email = request.form['email']
    password = request.form['password']
    
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM faculty WHERE email=%s AND password=%s", (email, password))
    faculty = cursor.fetchone()
    conn.close()
    
    if faculty:
        session['user_id'] = faculty['id']
        session['role'] = 'faculty'
        session['faculty_name'] = faculty['name']
        return redirect(url_for('faculty.faculty_dashboard'))
        
    flash('Invalid Faculty Credentials')
    return redirect(url_for('main.home'))

@faculty_bp.route('/faculty/select_class', methods=['POST'])
def select_class():
    if session.get('role') != 'faculty':
        return redirect(url_for('main.home'))
        
    year = request.form['year']
    dept = request.form['dept']
    section = request.form['section']
    
    session['class_context'] = {'year': year, 'dept': dept, 'section': section}
    return redirect(url_for('faculty.faculty_dashboard'))

@faculty_bp.route('/faculty/switch_class')
def switch_class():
    if session.get('role') != 'faculty':
        return redirect(url_for('main.home'))
    session.pop('class_context', None)
    return redirect(url_for('faculty.faculty_dashboard'))

@faculty_bp.route('/faculty/dashboard')
def faculty_dashboard():
    if session.get('role') != 'faculty':
        return redirect(url_for('main.home'))
        
    ctx = session.get('class_context')
    if not ctx:
        conn = get_db()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM class_sections")
        rows = cursor.fetchall()
        
        hierarchy = {}
        for r in rows:
            y = str(r['year'])
            d = r['dept']
            s = r['section']
            
            if y not in hierarchy: hierarchy[y] = {}
            if d not in hierarchy[y]: hierarchy[y][d] = []
            if s not in hierarchy[y][d]: hierarchy[y][d].append(s)
            
        conn.close()
        return render_template('select_class.html', hierarchy=hierarchy)
        
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("SELECT * FROM students WHERE year=%s AND dept=%s AND section=%s ORDER BY id ASC", 
                   (ctx['year'], ctx['dept'], ctx['section']))
    students = cursor.fetchall()
    
    from services.time_utils import get_current_period
    date_today = datetime.date.today().strftime('%Y-%m-%d')
    current_period = get_current_period()
    
    cursor.execute("""
        SELECT student_id, status FROM attendance 
        WHERE date = %s AND period = %s AND student_id IN (
            SELECT id FROM students WHERE year=%s AND dept=%s AND section=%s
        )
    """, (date_today, current_period, ctx['year'], ctx['dept'], ctx['section']))
    
    attendance_map = {row['student_id']: row['status'] for row in cursor.fetchall()}
    conn.close()
    
    ctx['current_period'] = current_period
    
    student_data = []
    for s in students:
        status = attendance_map.get(s['id'], 'Not Marked')
        s['status'] = status
        student_data.append(s)
    
    return render_template('faculty_dashboard.html', students=student_data, context=ctx)

@faculty_bp.route('/faculty/delete_student/<int:id>', methods=['POST'])
def delete_student(id):
    if session.get('role') != 'faculty':
        return redirect(url_for('main.home'))
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM students WHERE id=%s", (id,))
    conn.commit()
    conn.close()
    flash('Student Deleted')
    return redirect(url_for('faculty.faculty_dashboard'))

@faculty_bp.route('/faculty/edit_student/<int:id>', methods=['POST'])
def edit_student(id):
    if session.get('role') != 'faculty':
        return redirect(url_for('main.home'))
        
    name = request.form['name']
    roll_no = request.form['roll_no']
    parent_email = request.form['parent_email']
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE students SET name=%s, roll_no=%s, parent_email=%s WHERE id=%s
    """, (name, roll_no, parent_email, id))
    conn.commit()
    conn.close()
    flash('Student Updated')
    return redirect(url_for('faculty.faculty_dashboard'))

@faculty_bp.route('/faculty/mark_attendance/<int:id>', methods=['POST'])
def mark_manual_attendance(id):
    if session.get('role') != 'faculty':
        return redirect(url_for('main.home'))
        
    status = request.form['status']
    from services.time_utils import get_current_period
    
    date_today = datetime.date.today().strftime('%Y-%m-%d')
    time_now = datetime.datetime.now().strftime('%H:%M:%S')
    current_period = get_current_period()
    
    conn = get_db()
    cursor = conn.cursor(buffered=True)
    
    cursor.execute("DELETE FROM attendance WHERE student_id=%s AND date=%s", (id, date_today))
    cursor.execute("INSERT INTO attendance (student_id, date, time, status, period) VALUES (%s, %s, %s, %s, %s)",
                   (id, date_today, time_now, status, current_period))
                   
    conn.commit()
    conn.close()
    flash(f'Attendance updated to {status} ({current_period})')
    return redirect(url_for('faculty.faculty_dashboard'))

@faculty_bp.route('/faculty/add_student', methods=['POST'])
def add_student():
    if session.get('role') != 'faculty':
        return redirect(url_for('main.home'))
        
    ctx = session.get('class_context')
    name = request.form['name']
    roll_no = request.form['roll_no']
    parent_email = request.form['parent_email']
    password = roll_no
    
    img_path = None
    
    if 'photo' in request.files and request.files['photo'].filename != '':
        file = request.files['photo']
        filename = f"{roll_no}_{file.filename}"
        img_path = os.path.join(Config.UPLOAD_FOLDER, filename)
        file.save(img_path)
        
    elif 'webcam_image' in request.form and request.form['webcam_image'] != '':
        import base64
        data = request.form['webcam_image']
        if ',' in data:
            header, encoded = data.split(',', 1)
            data = encoded
            
        img_data = base64.b64decode(data)
        filename = f"{roll_no}_webcam.png"
        img_path = os.path.join(Config.UPLOAD_FOLDER, filename)
        with open(img_path, "wb") as f:
            f.write(img_data)
            
    else:
        flash('No photo provided (Upload or Capture)')
        return redirect(url_for('faculty.faculty_dashboard'))
        
    from services.face_engine import get_face_embedding_opencv
    embedding = get_face_embedding_opencv(img_path)
    
    if embedding is not None:
        encoding_str = serialize_encoding(embedding)
        conn = get_db()
        cursor = conn.cursor()
        try:
            cursor.execute("""
            INSERT INTO students (roll_no, name, year, dept, section, parent_email, password, face_encoding)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """, (roll_no, name, ctx['year'], ctx['dept'], ctx['section'], parent_email, password, encoding_str))
            conn.commit()
            flash(f'Student {name} added successfully')
        except Exception as err:
            flash(f'Database Error: {err}')
        conn.close()
    else:
        flash('No face detected in the photo (or model error)!')
        
    if os.path.exists(img_path):
        os.remove(img_path)
    
    return redirect(url_for('faculty.faculty_dashboard'))

@faculty_bp.route('/faculty/report')
def download_report():
    if session.get('role') != 'faculty':
        return redirect(url_for('main.home'))
        
    ctx = session.get('class_context')
    if not ctx:
        return redirect(url_for('faculty.faculty_dashboard'))
        
    date_today = request.args.get('date')
    if not date_today:
        date_today = datetime.date.today().strftime('%Y-%m-%d')
        
    from services.time_utils import get_current_period
    current_period = get_current_period()
    filepath = generate_excel_report(ctx, date_today, period_filter=current_period)
    
    if filepath and os.path.exists(filepath):
        return send_file(filepath, as_attachment=True)
    else:
        flash("Error generating report or No data found")
        return redirect(url_for('faculty.faculty_dashboard'))
