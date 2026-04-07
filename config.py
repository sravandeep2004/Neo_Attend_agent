import os
from dotenv import load_dotenv
load_dotenv()
class Config:
    # Database Configuration
    MYSQL_HOST = os.environ.get('MYSQL_HOST')
    if not MYSQL_HOST:
        raise RuntimeError("MYSQL_HOST environment variable not set.")
    MYSQL_PORT = int(os.environ.get('MYSQL_PORT', 3306))  # Default MySQL Port
    MYSQL_USER = os.environ.get('MYSQL_USER')
    if not MYSQL_USER:
        raise RuntimeError("MYSQL_USER environment variable not set.")
    MYSQL_PASSWORD = os.environ.get('MYSQL_PASSWORD')
    if not MYSQL_PASSWORD:
        raise RuntimeError("MYSQL_PASSWORD environment variable not set.")
    MYSQL_DB = os.environ.get('MYSQL_DB')
    if not MYSQL_DB:
        raise RuntimeError("MYSQL_DB environment variable not set.")

    # App Secret Key
    SECRET_KEY = os.environ.get('SECRET_KEY')
    if not SECRET_KEY:
        raise RuntimeError("SECRET_KEY environment variable not set. Please set it before running the application.")

    # Email functionality (for absentees)
    MAIL_SERVER = 'smtp.gmail.com'
    MAIL_PORT = 587
    MAIL_USE_TLS = True
    MAIL_USERNAME = os.environ.get('MAIL_USERNAME')
    if not MAIL_USERNAME:
        raise RuntimeError("MAIL_USERNAME environment variable not set.")
    MAIL_PASSWORD = os.environ.get('MAIL_PASSWORD')
    if not MAIL_PASSWORD:
        raise RuntimeError("MAIL_PASSWORD environment variable not set.")

    # Face Recognition Settings
    # Cosine Similarity Threshold for SFace (Higher is stricter). 
    # Default 0.363 is too loose for unregistered faces.
    # Set to 0.5 or 0.55 for high security.
    RECOGNITION_THRESHOLD = 0.5

    # Deprecated (Old Dlib setting)
    # TOLERANCE = 0.6 
    
    # "hog" = CPU (Fast, Less Accurate), "cnn" = GPU (Slower on CPU, More Accurate)
    # OpenCV DNN models are now used.
    DETECTION_MODEL = "yunet"
    
    # AMD GPU Optimization (Try enabling this if iGPU is selected by default)

    os.environ["OPENCV_OPENCL_DEVICE"] = ":GPU:1" # Forced to dgpu


    # Attendance Settings
    ENABLE_STRICT_SCHEDULE = False # Set to True to enforce Timetable checks
    COOLDOWN_SECONDS = 10 # 10s for testing (was 300)
    
    # Camera Settings
    # For Webcam: Use 0 (or 1)
    # For CCTV/IP Camera: Use RTSP URL like "rtsp://admin:password@192.168.1.64:554/stream"
    CAMERA_SOURCE = 0 
    
    # Run without popping up a window (for server/background use)
    HEADLESS_MODE = False
    
    # Uploads
    UPLOAD_FOLDER = 'uploads'
    MAX_CONTENT_LENGTH = 50 * 1024 * 1024  # 50MB limit to handle raw webcam Base64 strings
