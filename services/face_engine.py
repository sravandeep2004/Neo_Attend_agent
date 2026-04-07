import cv2
import os

# Paths to models (Using absolute or relative to CWD)
YUNET_PATH = "face_detection_yunet_2023mar.onnx"
SFACE_PATH = "face_recognition_sface_2021dec.onnx"

def get_face_embedding_opencv(image_path_or_bytes):
    """
    Generates 128D embedding using OpenCV YuNet + SFace.
    Returns: numpy array (flattened) or None if no face found.
    """
    # 1. Load Models
    if not os.path.exists(YUNET_PATH) or not os.path.exists(SFACE_PATH):
        print("Error: ONNX models not found.")
        return None
        
    detector = cv2.FaceDetectorYN.create(
        YUNET_PATH,
        "",
        (320, 320), # Init size, will update later
        0.9, # Score threshold
        0.3, # NMS threshold
        5000 # Top K
    )
    recognizer = cv2.FaceRecognizerSF.create(SFACE_PATH, "")
    
    # 2. Load Image
    img = cv2.imread(image_path_or_bytes)
    if img is None: return None
    
    # 3. Detect
    h, w, _ = img.shape
    detector.setInputSize((w, h))
    faces = detector.detect(img)
    
    # faces[1] contains results. faces[1] is None if no faces.
    if faces[1] is None:
        return None
        
    # Take the first face (largest confidence usually? or just first)
    # YuNet returns [x, y, w, h, x_re, y_re, ... 14 elements]
    face = faces[1][0]
    
    # 4. Align & Recognize
    aligned_face = recognizer.alignCrop(img, face)
    embedding = recognizer.feature(aligned_face) # Returns (1, 128)
    
    return embedding.flatten() # Return (128,)
