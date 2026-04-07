import json
import numpy as np

def serialize_encoding(encoding):
    """Converts numpy array encoding to JSON string"""
    if encoding is None:
        return None
    return json.dumps(encoding.tolist())

def deserialize_encoding(encoding_str):
    """Converts JSON string back to numpy array"""
    if not encoding_str:
        return None
    try:
        arr = np.array(json.loads(encoding_str))
        # Ensure it's 1D float32 for consistency
        return arr.flatten().astype(np.float32)
    except:
        return None
