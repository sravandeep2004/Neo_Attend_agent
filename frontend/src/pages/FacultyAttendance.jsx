import { useState, useEffect } from 'react';
import { Download, RefreshCw, Send, AlertTriangle } from 'lucide-react';
import axios from 'axios';
import FacultyHeader from '../components/FacultyHeader';
import TimelineTracker from '../components/TimelineTracker';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:5000/api';

const FacultyAttendance = () => {
    const navigate = useNavigate();
    const classContext = JSON.parse(localStorage.getItem('facultyClass') || '{}');
    const { year, dept, section } = classContext;

    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedPeriod, setSelectedPeriod] = useState(null);

    const fetchData = async () => {
        try {
            const res = await axios.get(`${API_BASE}/attendance`, {
                params: { year, dept, section, period: selectedPeriod }
            });
            setStudents(res.data);
        } catch (error) {
            console.error("Fetch error", error);
        }
    };

    useEffect(() => {
        if (!year || !dept || !section) {
            navigate('/select-class?mode=dashboard');
            return;
        }

        fetchData();
        const interval = setInterval(fetchData, 15000); // 15 seconds
        return () => clearInterval(interval);
    }, [year, dept, section, selectedPeriod]);

    const toggleAttendance = async (studentId, currentStatus) => {
        const newStatus = currentStatus === 'Present' ? 'Absent' : 'Present';
        try {
            await axios.post(`${API_BASE}/attendance/mark`, {
                student_id: studentId,
                status: newStatus,
                period: selectedPeriod
            });
            // Optimistic update
            setStudents(prev => prev.map(s => s.id === studentId ? { ...s, status: newStatus } : s));
        } catch (err) {
            console.error(err);
        }
    };

    const downloadReport = async () => {
        const date = new Date().toISOString().split('T')[0];
        window.location.href = `${API_BASE}/export/download?year=${year}&dept=${dept}&section=${section}&date=${date}`;
    };

    const handleEndDay = async () => {
        const confirmed = window.confirm(
            "Action: SEND PARENT ALERTS\n\n" +
            "This will generate and send email notifications to parents of absent students.\n" +
            "(Note: This also finalizes the daily attendance records)\n\n" +
            "Proceed with sending alerts?"
        );
        if (!confirmed) return;

        try {
            const res = await axios.post(`${API_BASE}/admin/alerts/daily`);
            alert(res.data.message || "Alerts sent successfully.");
            fetchData();
        } catch (e) {
            alert("Error sending alerts: " + (e.response?.data?.error || e.message));
        }
    };
    return (
        <div>
            <FacultyHeader />
            <TimelineTracker selectedPeriod={selectedPeriod} onPeriodSelect={setSelectedPeriod} />

            <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border shadow-sm animate-fade-in-up">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-lg text-neo-navy dark:text-white flex items-center gap-2">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neo-green opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-neo-green"></span>
                        </span>
                        Live Attendance Sheet
                    </h3>

                    <div className="flex gap-2">
                        <button onClick={handleEndDay} className="flex items-center gap-2 px-4 py-2 bg-neo-blue hover:bg-blue-600 text-white rounded-lg text-sm font-bold transition shadow-lg shadow-blue-500/20">
                            <Send className="w-4 h-4" /> Send Parent Alerts
                        </button>

                        <button onClick={downloadReport} className="flex items-center gap-2 px-4 py-2 bg-neo-green bg-[#28a745] text-white rounded-lg text-sm font-bold hover:opacity-90 transition shadow-lg shadow-green-500/20">
                            <Download className="w-4 h-4" /> Export Excel
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="text-neo-subtext border-b border-neo-border dark:border-white/10 bg-neo-bg dark:bg-white/5">
                            <tr>
                                <th className="p-4 rounded-tl-xl">Roll No</th>
                                <th className="p-4">Name</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right rounded-tr-xl">Override</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neo-border dark:divide-white/5">
                            {students.map(s => (
                                <tr key={s.id} className={`transition-colors group border-b border-transparent ${
                                    s.status === 'Present' 
                                        ? 'bg-green-100/40 dark:bg-green-900/20 hover:bg-green-100/70 dark:hover:bg-green-900/40 border-green-200 dark:border-green-800/50' 
                                        : 'bg-red-100/40 dark:bg-red-900/20 hover:bg-red-100/70 dark:hover:bg-red-900/40 border-red-200 dark:border-red-800/50'
                                }`}>
                                    <td className={`p-4 font-mono font-medium ${s.status === 'Present' ? 'text-green-900 dark:text-green-100' : 'text-red-900 dark:text-red-100'}`}>{s.roll_no}</td>
                                    <td className={`p-4 font-medium ${s.status === 'Present' ? 'text-green-900 dark:text-green-100' : 'text-red-900 dark:text-red-100'}`}>{s.name}</td>
                                    <td className="p-4">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm ${s.status === 'Present'
                                            ? 'bg-[#28a745] dark:bg-green-600'
                                            : 'bg-[#dc3545] dark:bg-red-600'
                                            }`}>
                                            {s.status}
                                        </span>
                                    </td>
                                    <td className="p-4 text-right">
                                        <button
                                            onClick={() => toggleAttendance(s.id, s.status)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold text-white transition-all transform active:scale-95 shadow-sm ${s.status !== 'Present'
                                                ? 'bg-[#28a745] hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-500'
                                                : 'bg-[#dc3545] hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500'
                                                }`}
                                        >
                                            {s.status !== 'Present' ? 'Mark Present' : 'Mark Absent'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default FacultyAttendance;
