import { useState, useEffect, useRef } from 'react';

import { Plus, Camera, X, Trash2, Edit2, RotateCcw } from 'lucide-react';
import axios from 'axios';
import FacultyHeader from '../components/FacultyHeader';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:5000/api';

const FacultyStudents = () => {
    const navigate = useNavigate();
    const classContext = JSON.parse(localStorage.getItem('facultyClass') || '{}');
    const { year, dept, section } = classContext;

    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Form State
    const [newStudent, setNewStudent] = useState({ name: '', roll_no: '', parent_email: '' });
    const [editingId, setEditingId] = useState(null); // Track if editing

    // Photo Logic (Hidden during Edit for now as per request "wrong name or email")
    const [photoMode, setPhotoMode] = useState('upload');
    const [photoFile, setPhotoFile] = useState(null);
    const [webcamImage, setWebcamImage] = useState(null);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [isCameraOn, setIsCameraOn] = useState(false);
    const [stream, setStream] = useState(null);

    useEffect(() => {
        if (!year || !dept || !section) {
            navigate('/select-class?mode=dashboard');
            return;
        }
        fetchStudents();
    }, [year, dept, section, refreshTrigger]);

    const fetchStudents = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_BASE}/students`, {
                params: { year, dept, section }
            });
            setStudents(res.data);
        } catch (error) {
            console.error("Fetch error", error);
        } finally {
            setLoading(false);
        }
    };

    // Camera Logic
    useEffect(() => {
        if (isCameraOn && videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [isCameraOn, stream]);

    useEffect(() => {
        return () => {
            if (stream) stream.getTracks().forEach(track => track.stop());
        };
    }, [stream]);

    const startCamera = async () => {
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
            setStream(mediaStream);
            setIsCameraOn(true);
        } catch (err) {
            alert("Could not access camera: " + err.message);
        }
    };

    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
        setIsCameraOn(false);
    };

    const capturePhoto = () => {
        if (videoRef.current && canvasRef.current) {
            const context = canvasRef.current.getContext('2d');
            
            // Constrain maximum width for processing efficiency without losing biometric fidelity
            const MAX_WIDTH = 640;
            const videoW = videoRef.current.videoWidth;
            const videoH = videoRef.current.videoHeight;
            
            const scale = videoW > MAX_WIDTH ? MAX_WIDTH / videoW : 1;
            canvasRef.current.width = videoW * scale;
            canvasRef.current.height = videoH * scale;
            
            context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
            
            // Use JPEG encoding with 80% quality to crush payload size natively
            const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
            setWebcamImage(dataUrl);
            stopCamera();
        }
    };

    const handleEdit = (student) => {
        setEditingId(student.id);
        setNewStudent({
            name: student.name,
            roll_no: student.roll_no,
            parent_email: student.parent_email || ''
        });
        // Scroll to form?
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setNewStudent({ name: '', roll_no: '', parent_email: '' });
    };

    

    const handleAddStudent = async (e) => {
        e.preventDefault();

        if (editingId) {
            // EDIT MODE
            try {
                // Send JSON for Edit
                await axios.put(`${API_BASE}/students/${editingId}`, newStudent);
                alert("Student updated successfully!");
                handleCancelEdit();
                setRefreshTrigger(p => p + 1);
            } catch (err) {
                alert(err.response?.data?.error || "Error updating student");
            }
            return;
        }

        // CREATE MODE
        const formData = new FormData();
        formData.append('name', newStudent.name);
        formData.append('roll_no', newStudent.roll_no);
        formData.append('parent_email', newStudent.parent_email);
        formData.append('year', year);
        formData.append('dept', dept);
        formData.append('section', section);

        if (photoMode === 'upload' && photoFile) {
            formData.append('photo', photoFile);
        } else if (photoMode === 'webcam' && webcamImage) {
            formData.append('webcam_image', webcamImage);
        } else {
            alert("Please provide a photo");
            return;
        }

        try {
            await axios.post(`${API_BASE}/students`, formData);
            alert("Student added successfully!");
            setNewStudent({ name: '', roll_no: '', parent_email: '' });
            setPhotoFile(null);
            setWebcamImage(null);
            setRefreshTrigger(p => p + 1);
        } catch (err) {
            alert(err.response?.data?.error || "Error adding student");
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Are you sure?")) return;
        try {
            await axios.delete(`${API_BASE}/students/${id}`);
            setRefreshTrigger(p => p + 1);
            alert("Student deleted");
        } catch (err) {
            alert("Error deleting student");
        }
    };

    return (
        <div>
            <FacultyHeader />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up">
                {/* Form */}
                <div className="lg:col-span-1 bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border h-fit">
                    <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white flex items-center justify-between">
                        <span className="flex items-center gap-2">
                            {editingId ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                            {editingId ? 'Edit Student' : 'Add Student'}
                        </span>
                        {editingId && (
                            <button onClick={handleCancelEdit} className="text-xs text-neo-red flex items-center gap-1 hover:underline">
                                <RotateCcw className="w-3 h-3" /> Cancel
                            </button>
                        )}
                    </h3>

                    <form onSubmit={handleAddStudent} className="space-y-4">
                        <input placeholder="Full Name" value={newStudent.name} onChange={e => setNewStudent({ ...newStudent, name: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 text-sm dark:text-white" required />
                        <input placeholder="Roll Number" value={newStudent.roll_no} onChange={e => setNewStudent({ ...newStudent, roll_no: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 text-sm dark:text-white" required />
                        <input type="email" placeholder="Parent Email" value={newStudent.parent_email} onChange={e => setNewStudent({ ...newStudent, parent_email: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 text-sm dark:text-white" required />

                        {/* Photo Inputs Only for Create Mode currently */}
                        {!editingId && (
                            <div className="space-y-2">
                                <div className="flex bg-neo-bg dark:bg-white/5 p-1 rounded-lg">
                                    <button type="button" onClick={() => { setPhotoMode('upload'); stopCamera(); }} className={`flex-1 py-1 text-xs rounded-md ${photoMode === 'upload' ? 'bg-white dark:bg-white/20 shadow' : ''} dark:text-white`}>Upload</button>
                                    <button type="button" onClick={() => setPhotoMode('webcam')} className={`flex-1 py-1 text-xs rounded-md ${photoMode === 'webcam' ? 'bg-white dark:bg-white/20 shadow' : ''} dark:text-white`}>Webcam</button>
                                </div>

                                {photoMode === 'upload' ? (
                                    <input type="file" onChange={e => setPhotoFile(e.target.files[0])} className="w-full text-xs text-neo-subtext" accept="image/*" />
                                ) : (
                                    <div className="bg-black/10 dark:bg-black/50 rounded-lg overflow-hidden h-40 flex items-center justify-center relative">
                                        {!isCameraOn && !webcamImage && (
                                            <button type="button" onClick={startCamera} className="flex items-center gap-2 px-3 py-1 bg-neo-blue text-white rounded-lg text-xs"><Camera className="w-3 h-3" /> Start Camera</button>
                                        )}
                                        {isCameraOn && (
                                            <>
                                                <video ref={videoRef} autoPlay className="absolute inset-0 w-full h-full object-cover" />
                                                <button type="button" onClick={capturePhoto} className="absolute bottom-2 bg-white text-black px-3 py-1 rounded-full text-xs font-bold z-10 shadow-lg">Capture</button>
                                            </>
                                        )}
                                        {webcamImage && !isCameraOn && (
                                            <>
                                                <img src={webcamImage} className="absolute inset-0 w-full h-full object-cover" />
                                                <button type="button" onClick={() => { setWebcamImage(null); startCamera(); }} className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full"><X className="w-3 h-3" /></button>
                                            </>
                                        )}
                                        <canvas ref={canvasRef} width="320" height="240" className="hidden"></canvas>
                                    </div>
                                )}
                            </div>
                        )}

                        <button type="submit" className={`w-full py-3 text-white font-bold rounded-xl transition ${editingId ? 'bg-neo-blue hover:bg-blue-600' : 'bg-neo-green hover:opacity-90 bg-[#28a745]'}`}>
                            {editingId ? 'Update Student' : 'Enroll Student'}
                        </button>
                    </form>
                </div>

                {/* List */}
                <div className="lg:col-span-2 bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border min-h-[500px]">
                    <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white">Enrolled Students ({students.length})</h3>
                    <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2">
                        {students.map(s => (
                            <div key={s.id} className="flex items-center justify-between p-4 bg-neo-bg dark:bg-white/5 rounded-xl border border-transparent hover:border-neo-border dark:hover:border-white/10 transition-colors">
                                <div>
                                    <p className="font-bold text-neo-navy dark:text-white">{s.name}</p>
                                    <p className="text-xs text-neo-subtext">{s.roll_no} • {s.parent_email}</p>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => handleEdit(s)} className="p-2 text-neo-blue hover:bg-neo-blue/10 rounded-lg transition-colors">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(s.id)} className="p-2 text-neo-red hover:bg-neo-red/10 rounded-lg transition-colors">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {students.length === 0 && !loading && <p className="text-center text-neo-subtext py-10">No students found.</p>}
                        {loading && <p className="text-center text-neo-subtext py-10">Loading...</p>}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FacultyStudents;
