from flask import Blueprint, render_template, request, redirect, url_for, session, flash
from database.connection import get_db_connection
from config import Config

student_bp = Blueprint('student', __name__)

def get_db():
    return get_db_connection(Config.MYSQL_DB)

@student_bp.route('/login/student', methods=['POST'])
def login_student():
    roll_no = request.form['roll_no']
    password = request.form['password']
    
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM students WHERE roll_no=%s AND password=%s", (roll_no, password))
    student = cursor.fetchone()
    conn.close()
    
    if student:
        session['user_id'] = student['id']
        session['role'] = 'student'
        session['student_name'] = student['name']
        return redirect(url_for('student.student_dashboard'))
        
    flash('Invalid Student Login')
    return redirect(url_for('main.home'))

@student_bp.route('/student/dashboard')
def student_dashboard():
    if session.get('role') != 'student':
        return redirect(url_for('main.home'))
        
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM attendance WHERE student_id=%s ORDER BY date DESC, time DESC", (session['user_id'],))
    records = cursor.fetchall()
    conn.close()
    
    return render_template('student_dashboard.html', records=records, name=session['student_name'])
