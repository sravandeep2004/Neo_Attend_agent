import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from config import Config
from database.connection import get_db_connection
import datetime

def send_email_notification(parent_email, student_name, subject, body_html):
    """Generic email sender supporting HTML"""
    sender_email = Config.MAIL_USERNAME
    sender_password = Config.MAIL_PASSWORD
    
    msg = MIMEMultipart()
    msg['From'] = sender_email
    msg['To'] = parent_email
    msg['Subject'] = subject
    msg.attach(MIMEText(body_html, 'html'))

    try:
        server = smtplib.SMTP(Config.MAIL_SERVER, Config.MAIL_PORT)
        server.starttls()
        server.login(sender_email, sender_password)
        text = msg.as_string()
        server.sendmail(sender_email, parent_email, text)
        server.quit()
        print(f"Email sent to {parent_email}")
        return True
    except Exception as e:
        print(f"Failed to send email: {e}")
        return False

def get_html_template(student_name, date_str, missed_items, is_full_absent):
    """Generates Modern HTML Email Template with Subject Names (Multi-Row Table)"""
    
    # Chunk periods into groups of 4 to prevent overflow
    def chunk_list(lst, n):
        for i in range(0, len(lst), n):
            yield lst[i:i + n]
            
    rows_html = ""
    chunks = list(chunk_list(missed_items, 4)) # 4 items per row
    
    for chunk in chunks:
        row_content = ""
        for p_label, subject in chunk:
             display_text = subject if subject else p_label
             sub_label = p_label if subject else ""
             
             cell_content = f"<div>{display_text}</div>"
             if sub_label:
                 cell_content += f"<div style='font-size: 10px; opacity: 0.8;'>{sub_label}</div>"

             row_content += f'<td style="padding: 10px 5px; border: 1px solid #ddd; background-color: #ffe6e6; color: #d9534f; font-weight: bold; text-align: center; width: 25%;">{cell_content}</td>'
        
        # Fill remaining cells if last row is incomplete (for alignment)
        balance = 4 - len(chunk)
        if balance > 0:
            for _ in range(balance):
                row_content += '<td style="padding: 10px 5px; border: none; background: transparent;"></td>'

        rows_html += f"<tr>{row_content}</tr>"

    status_color = "#d9534f" if is_full_absent else "#f0ad4e"
    status_text = "Absent" if is_full_absent else "Partial Absence"
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f9; color: #333; margin: 0; padding: 20px; }}
            .container {{ max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); border-top: 6px solid {status_color}; }}
            .header {{ text-align: center; border-bottom: 2px solid #f0f0f0; padding-bottom: 20px; margin-bottom: 20px; }}
            .header h1 {{ margin: 0; color: {status_color}; font-size: 24px; }}
            .header h3 {{ margin: 5px 0 0; color: #888; font-weight: normal; font-size: 16px; }}
            .content {{ line-height: 1.6; font-size: 16px; color: #555; }}
            .highlight {{ font-weight: bold; color: #333; }}
            .date-badge {{ display: inline-block; background-color: #eef2f7; color: #5a6e85; padding: 5px 12px; border-radius: 20px; font-size: 14px; margin-bottom: 20px; font-weight: 600; }}
            .alert-box {{ background-color: #fff5f5; border-left: 4px solid #d9534f; padding: 15px; margin: 20px 0; border-radius: 4px; }}
            .periods-table {{ width: 100%; margin-top: 10px; border-collapse: separate; border-spacing: 5px; }}
            .footer {{ margin-top: 30px; text-align: center; font-size: 12px; color: #aaa; border-top: 1px solid #eee; padding-top: 20px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>{status_text} Alert</h1>
                <h3>NeoAttend Notification System</h3>
            </div>
            
            <div style="text-align: center;">
                <span class="date-badge">📅 {date_str} (Today)</span>
            </div>

            <div class="content">
                <p>Dear Parent,</p>
                <p>This is to inform you that your ward <span class="highlight">{student_name}</span> has missed the following classes today.</p>
                
                <div class="alert-box">
                    <p style="margin: 0 0 10px 0; font-weight: bold; color: #d9534f; text-align: center;">Missed Classes:</p>
                    <table class="periods-table">
                        {rows_html}
                    </table>
                </div>

                <p>Please ensure they attend classes regularly to maintain the required attendance percentage.</p>
            </div>

            <div class="footer">
                <p>This is an automated message. Please do not reply directly to this email.</p>
                <p>&copy; {datetime.date.today().year} NeoAttend Agent</p>
            </div>
        </div>
    </body>
    </html>
    """
    return html

def process_daily_notifications(date=None):
    """Checks attendance for the whole day and sends specific alerts"""
    if not date:
        date = datetime.date.today().strftime('%Y-%m-%d')
        
    day_name = datetime.datetime.strptime(date, '%Y-%m-%d').strftime('%A')
    
    conn = get_db_connection(Config.MYSQL_DB)
    if not conn: return 0
    
    cursor = conn.cursor(dictionary=True)
    
    # 1. Get Today's Global Slots (Timeline)
    cursor.execute("SELECT period_num, start_time, end_time, type FROM timetable WHERE day_of_week=%s AND type='Class' ORDER BY period_num", (day_name,))
    schedule = cursor.fetchall()
    
    if not schedule:
        print("No classes scheduled for today.")
        conn.close()
        return 0
        
    # Identify Completed Periods
    is_today = (date == datetime.date.today().strftime('%Y-%m-%d'))
    now_time = datetime.datetime.now().time()
    
    passed_period_nums = []
    
    for s in schedule:
        s_end = (datetime.datetime.min + s['end_time']).time() if isinstance(s['end_time'], datetime.timedelta) else s['end_time']
        
        if not is_today or s_end <= now_time:
            passed_period_nums.append(s['period_num'])
            
    if not passed_period_nums:
        print("No periods have completed yet today.")
        conn.close()
        return 0
    
    expected_set = set(passed_period_nums) # Set of Integers [1, 2, 3...]
    
    # 2. Get Class Mappings (Year+Dept+Section -> class_id)
    cursor.execute("SELECT id, year, dept, section FROM class_sections")
    class_rows = cursor.fetchall()
    class_map = {} # {(year, dept, sec): class_id}
    for c in class_rows:
        key = (str(c['year']), c['dept'], c['section'])
        class_map[key] = c['id']

    # 3. Get Class Subjects for Today (class_id + period_num -> subject)
    cursor.execute("SELECT class_id, period_num, subject FROM class_subjects WHERE day_of_week=%s", (day_name,))
    subject_rows = cursor.fetchall()
    subject_map = {} # {(class_id, period_num): subject_name}
    for sub in subject_rows:
        subject_map[(sub['class_id'], sub['period_num'])] = sub['subject']

    # 4. Get All Students
    cursor.execute("SELECT id, name, parent_email, year, dept, section FROM students")
    students = cursor.fetchall()
    
    sent_count = 0
    
    for student in students:
        pid = student['id']
        name = student['name']
        email = student['parent_email']
        
        if not email: continue
        
        # 5. Get Attendance for THIS student today
        cursor.execute("SELECT period FROM attendance WHERE student_id=%s AND date=%s AND status='Present'", (pid, date))
        attended_rows = cursor.fetchall()
        
        # Determine Attended Period Numbers
        attended_nums = []
        for r in attended_rows:
             # period string format is "Period X" usually from mark API.
             # Or "General" if not matched.
             p_str = r['period']
             if p_str and p_str.startswith('Period '):
                 try:
                     num = int(p_str.replace('Period ', ''))
                     attended_nums.append(num)
                 except: pass

        attended_set = set(attended_nums)
        
        # Check if the student was manually overridden globally ("General")
        has_general_present = any(r['period'] == 'General' for r in attended_rows)
        if has_general_present:
            continue
            
        # Filter attended set to only passed periods
        attended_in_passed = attended_set.intersection(expected_set)
        
        # Missed Integers
        missed_nums = list(expected_set - attended_in_passed)
        missed_nums.sort()
        
        if len(attended_in_passed) == len(expected_set):
            # All present
            continue
            
        is_full_absent = (len(attended_in_passed) == 0)
        
        # Build Table Items: (Label, Subject)
        missed_items = []
        
        # Lookup Class ID
        student_key = (str(student['year']), student['dept'], student['section'])
        class_id = class_map.get(student_key)
        
        for num in missed_nums:
            label = f"P{num}"
            subject = None
            if class_id:
                # Lookup Subject
                subject_key = (class_id, num)
                subject = subject_map.get(subject_key, "")
            
            # If no subject mapped (e.g. Free Period), maybe don't show? 
            # Or show "Free" or "Period X". 
            # User wants subject names. If empty, fallback to Label.
            missed_items.append((label, subject))
            
        subject_line = f"Attendance Alert: {name} - {date}"
        html_body = get_html_template(name, date, missed_items, is_full_absent)
        
        if send_email_notification(email, name, subject_line, html_body):
            sent_count += 1
            
    conn.close()
    return sent_count
