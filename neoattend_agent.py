import cv2
import numpy as np
import threading
import time
import sys
import logging
from config import Config
from services.face_engine import YUNET_PATH, SFACE_PATH
from services.attendance import get_known_faces, get_present_students, mark_attendance
from services.time_utils import get_current_period

# Configure Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

class FaceRecognitionEngine:
    """
    Encapsulates OpenCV YuNet (Detection) and SFace (Recognition) models.
    """
    def __init__(self, yunet_path, sface_path, conf_threshold=0.8):
        self.yunet_path = yunet_path
        self.sface_path = sface_path
        self.conf_threshold = conf_threshold
        self.detector = None
        self.recognizer = None
        # Lazy Init
        
    def load_models(self):
        try:
            # Enable OpenCL
            cv2.ocl.setUseOpenCL(True)
            logging.info(f"OpenCL Enabled: {cv2.ocl.useOpenCL()}")

            self.detector = cv2.FaceDetectorYN.create(
                self.yunet_path, "", (320, 320), self.conf_threshold, 0.3, 5000
            )
            self.recognizer = cv2.FaceRecognizerSF.create(self.sface_path, "")
            logging.info("OpenCV Models Loaded Successfully")
        except Exception as e:
            logging.error(f"Failed to load OpenCV models: {e}")
            raise

    def process_frame(self, frame, known_encodings, known_names, known_ids, current_marked_ids):
        """
        Detects and Recognizes faces in the frame.
        """
        if self.detector is None or self.recognizer is None:
            return [], []

        h, w, _ = frame.shape
        self.detector.setInputSize((w, h))
        
        # 1. Detection
        faces = self.detector.detect(frame)
        results = []
        newly_marked = []

        if faces[1] is None:
            return results, newly_marked

        # 2. Recognition Loop
        for face in faces[1]:
            box = face[0:4].astype(int)
            
            # Align & Extract Feature
            aligned_face = self.recognizer.alignCrop(frame, face)
            face_feature = self.recognizer.feature(aligned_face)

            # Match against known faces
            best_score = 0.0
            best_idx = -1

            # Optimization: Check if known_encodings is empty
            if len(known_encodings) > 0:
                for idx, known_emb in enumerate(known_encodings):
                    known_emb_reshaped = known_emb.reshape(1, 128) if known_emb.ndim == 1 else known_emb
                    score = self.recognizer.match(face_feature, known_emb_reshaped, cv2.FaceRecognizerSF_FR_COSINE)
                    if score > best_score:
                        best_score = score
                        best_idx = idx

            # Identify
            name = "Unknown"
            student_id = None
            color = (0, 0, 255) # Red for Unknown

            if best_score > Config.RECOGNITION_THRESHOLD: # Threshold (0.5)
                name = known_names[best_idx]
                student_id = known_ids[best_idx]
                color = (0, 255, 0) # Green for Known

                # Attendance Logic
                if student_id not in current_marked_ids:
                    if mark_attendance(student_id, name):
                        newly_marked.append(student_id)

            results.append((box, name, color))

        return results, newly_marked

class NeoAttendApp:
    def __init__(self, source=0, filter_year=None, filter_dept=None, filter_section=None):
        self.source = source
        self.filter_year = filter_year
        self.filter_dept = filter_dept
        self.filter_section = filter_section
        
        self.is_running = False
        self.ai_ready = False
        self.current_frame = None
        self.display_data = [] 
        self.lock = threading.Lock()
        self.status_message = "Initializing Camera..."
        
        # Cache
        self.known_ids = []
        self.known_names = []
        self.known_encodings = []
        self.marked_session_ids = set()
        
        # Engine (Empty init)
        self.engine = FaceRecognitionEngine(YUNET_PATH, SFACE_PATH)

    def _async_loader(self):
        """Background thread to load heavy assets"""
        logging.info("Starting background loader...")
        
        # 1. Load Models
        self.with_status("Loading AI Models...")
        self.engine.load_models()
        
        # 2. Load DB Data
        self.with_status("Fetching Student Data...")
        self.known_ids, self.known_names, self.known_encodings = get_known_faces(
            self.filter_year, self.filter_dept, self.filter_section
        )
        logging.info(f"Loaded {len(self.known_names)} faces.")
        
        # 3. Initial Sync
        self.with_status("Syncing Attendance...")
        period = get_current_period()
        self.marked_session_ids = get_present_students(period)
        
        # Ready
        self.ai_ready = True
        self.with_status("System Active")
        logging.info("NeoAttend_Agent Ready.")

    def with_status(self, msg):
        with self.lock:
            self.status_message = msg

    def _processing_loop(self):
        """Background thread for heavy AI processing"""
        last_sync_time = time.time()
        SYNC_INTERVAL = 10
        
        while self.is_running:
            if not self.ai_ready:
                time.sleep(0.5)
                continue

            # 1. Sync Cache Periodically
            if time.time() - last_sync_time > SYNC_INTERVAL:
                try:
                    period = get_current_period()
                    self.marked_session_ids = get_present_students(period)
                    last_sync_time = time.time()
                except Exception as e:
                    logging.warning(f"Sync failed: {e}")

            # 2. Get Frame safely
            frame_to_process = None
            with self.lock:
                if self.current_frame is not None:
                    frame_to_process = self.current_frame.copy()
            
            if frame_to_process is None:
                time.sleep(0.01)
                continue

            # 3. Process
            results, newly_marked = self.engine.process_frame(
                frame_to_process, 
                self.known_encodings, 
                self.known_names, 
                self.known_ids, 
                self.marked_session_ids
            )
            
            # 4. Update State
            if newly_marked:
                for mid in newly_marked:
                    self.marked_session_ids.add(mid)

            with self.lock:
                self.display_data = results
    
    def run(self):
        # Open Camera FIRST (Instant Feedback)
        cap = cv2.VideoCapture(self.source)
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
        
        if not cap.isOpened():
            logging.error(f"Cannot open camera source: {self.source}")
            return

        self.is_running = True
        
        # Start AI Loader Thread
        loader_thread = threading.Thread(target=self._async_loader)
        loader_thread.daemon = True
        loader_thread.start()
        
        # Start AI Processing Thread
        proc_thread = threading.Thread(target=self._processing_loop)
        proc_thread.daemon = True
        proc_thread.start()
        
        logging.info("Camera Started. AI Loading in background...")
        
        try:
            while True:
                ret, frame = cap.read()
                if not ret:
                    logging.warning("Failed to read frame")
                    break
                
                # Update shared frame
                with self.lock:
                    self.current_frame = frame
                    current_results = self.display_data
                    status = self.status_message
                    is_ready = self.ai_ready

                # Draw UI (Main Thread)
                if not Config.HEADLESS_MODE:
                    if is_ready:
                        self._draw_ui(frame, current_results)
                    else:
                        # Draw Loading Overlay
                        h, w, _ = frame.shape
                        cv2.rectangle(frame, (0, h-50), (w, h), (0,0,0), cv2.FILLED)
                        cv2.putText(frame, f"STATUS: {status}", (20, h-20), 
                                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
                        
                        # Spinner visualization (Simple pulsing circle)
                        cx, cy = w//2, h//2
                        radius = int(20 + 5 * np.sin(time.time() * 10))
                        cv2.circle(frame, (cx, cy), radius, (0, 255, 255), 2)

                    cv2.imshow('NeoAttend Agent', frame)
                    
                    if cv2.waitKey(1) & 0xFF == ord('q'):
                        break
        except KeyboardInterrupt:
            pass
        finally:
            self.is_running = False
            cap.release()
            cv2.destroyAllWindows()
            logging.info("System Shutdown Gracefully")

    def _draw_ui(self, frame, results):
        for box, text, color in results:
            x, y, w, h = box
            
            # Box
            cv2.rectangle(frame, (x, y), (x+w, y+h), color, 3)
            
            # Text Background
            font = cv2.FONT_HERSHEY_SIMPLEX
            (tw, th), _ = cv2.getTextSize(text, font, 0.8, 2)
            cv2.rectangle(frame, (x, y - th - 10), (x + tw + 10, y), color, cv2.FILLED)
            
            # Text
            cv2.putText(frame, text, (x + 5, y - 5), font, 0.8, (255, 255, 255), 2)

if __name__ == "__main__":
    # Parse CLI Args
    source = Config.CAMERA_SOURCE
    if len(sys.argv) > 1 and sys.argv[1].isdigit():
        source = int(sys.argv[1])
        
    year = sys.argv[2] if len(sys.argv) > 2 else None
    dept = sys.argv[3] if len(sys.argv) > 3 else None
    section = sys.argv[4] if len(sys.argv) > 4 else None

    app = NeoAttendApp(source, year, dept, section)
    app.run()
