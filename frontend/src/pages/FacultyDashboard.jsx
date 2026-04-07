import { useState, useEffect } from 'react';
import { Users, CheckCircle, XCircle, Clock, TrendingUp, AlertCircle, Send } from 'lucide-react';
import axios from 'axios';
import FacultyHeader from '../components/FacultyHeader';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API_BASE = 'http://localhost:5000/api';

const FacultyDashboard = () => {
    const navigate = useNavigate();
    const classContext = JSON.parse(localStorage.getItem('facultyClass') || '{}');
    const { year, dept, section } = classContext;

    const [students, setStudents] = useState([]);
    const [dashboardStats, setDashboardStats] = useState(null);
    const [analyticsData, setAnalyticsData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!year || !dept || !section) {
            navigate('/select-class?mode=dashboard');
            return;
        }
        fetchStats();
    }, [year, dept, section]);

    const fetchStats = async () => {
        setLoading(true);
        try {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            
            // Fetch multiple data sources concurrently
            const [attendanceRes, statsRes, analyticsRes] = await Promise.all([
                axios.get(`${API_BASE}/attendance`, { params: { year, dept, section } }),
                axios.get(`${API_BASE}/stats/faculty/${user.id}`),
                axios.get(`${API_BASE}/stats/class/analytics`, { params: { year, dept, section, days: 7 } })
            ]);
            
            setStudents(attendanceRes.data);
            setDashboardStats(statsRes.data);
            setAnalyticsData(analyticsRes.data);
        } catch (error) {
            console.error("Fetch error", error);
            alert("Failed to fetch attendance data.");
        } finally {
            setLoading(false);
        }
    };

    // Calculations
    const totalStudents = students.length;
    const presentCount = students.filter(s => s.status === 'Present').length;
    // With Default-Absent logic, everyone not Present is Absent
    // However, API returns 'Absent' explicitly now.
    const absentCount = students.filter(s => s.status === 'Absent').length;

    // Unmarked is unused but technically 0
    // const notMarkedCount = totalStudents - presentCount - absentCount; 

    const attendanceRate = totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;

    // Simple Time-based Period Logic (Frontend estimation)
    const getCurrentPeriod = () => {
        const hour = new Date().getHours();
        if (hour >= 9 && hour < 10) return 'Period 1';
        if (hour >= 10 && hour < 11) return 'Period 2';
        if (hour >= 11 && hour < 12) return 'Period 3';
        if (hour >= 12 && hour < 13) return 'Lunch Break';
        if (hour >= 13 && hour < 14) return 'Period 4';
        if (hour >= 14 && hour < 15) return 'Period 5';
        if (hour >= 15 && hour < 16) return 'Period 6';
        return 'Free / After Hours';
    };

    return (
        <div>
            <FacultyHeader />

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 animate-fade-in-up">
                {/* Total Students */}
                <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border shadow-sm flex flex-col justify-between h-32">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-sm font-medium text-neo-subtext">Total Students</p>
                            <h3 className="text-3xl font-bold text-neo-navy dark:text-white mt-1">{totalStudents}</h3>
                        </div>
                        <div className="p-3 bg-neo-blue/10 rounded-xl">
                            <Users className="w-6 h-6 text-neo-blue" />
                        </div>
                    </div>
                </div>

                {/* Present */}
                <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border shadow-sm flex flex-col justify-between h-32">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-sm font-medium text-neo-subtext">Present Today</p>
                            <h3 className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">{presentCount}</h3>
                        </div>
                        <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
                            <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                        </div>
                    </div>
                    {totalStudents > 0 && <div className="w-full bg-gray-100 dark:bg-white/10 h-1.5 rounded-full mt-2 overflow-hidden">
                        <div className="h-full bg-green-500 rounded-full" style={{ width: `${attendanceRate}%` }}></div>
                    </div>}
                </div>

                {/* Absent */}
                <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border shadow-sm flex flex-col justify-between h-32">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-sm font-medium text-neo-subtext">Absent</p>
                            <h3 className="text-3xl font-bold text-red-600 dark:text-red-400 mt-1">{absentCount}</h3>
                        </div>
                        <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-xl">
                            <XCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
                        </div>
                    </div>
                </div>

                {/* Current Period */}
                <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border shadow-sm flex flex-col justify-between h-32">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-sm font-medium text-neo-subtext">Current Session</p>
                            <h3 className="text-xl font-bold text-neo-navy dark:text-white mt-1">{getCurrentPeriod()}</h3>
                        </div>
                        <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                            <Clock className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                        </div>
                    </div>
                    <p className="text-xs text-green-500 font-medium flex items-center gap-1 mt-auto">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> Active
                    </p>
                </div>
            </div>

            {/* BOTTOM SECTION: Left (Stats & Actions) + Right (Live Feed) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* LEFT COLUMN */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border h-full flex flex-col">
                    <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-neo-blue" /> Quick Stats
                    </h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-neo-bg dark:bg-white/5 rounded-xl">
                            <span className="text-sm font-medium">Attendance Rate</span>
                            <span className="font-bold text-neo-navy dark:text-white">{attendanceRate}%</span>
                        </div>
                        {/* REPLACED Unmarked with Alerts Pending */}
                        <div className="flex items-center justify-between p-3 bg-neo-bg dark:bg-white/5 rounded-xl">
                            <span className="text-sm font-medium flex items-center gap-2"><Send className="w-3 h-3 text-neo-blue" /> Alerts Pending</span>
                            <span className="font-bold text-neo-blue">{absentCount}</span>
                        </div>
                    </div>
                </div>

                <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border h-full flex flex-col">
                    <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-orange-500" /> Essential Actions
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                        <button onClick={() => navigate('/faculty/attendance')} className="p-4 bg-neo-bg dark:bg-white/5 hover:bg-neo-blue/5 hover:border-neo-blue/50 border border-transparent rounded-xl transition-all text-center">
                            <CheckCircle className="w-6 h-6 text-neo-blue mx-auto mb-2" />
                            <span className="text-sm font-medium block">Mark Attend.</span>
                        </button>
                        <button onClick={() => navigate('/faculty/students')} className="p-4 bg-neo-bg dark:bg-white/5 hover:bg-neo-blue/5 hover:border-neo-blue/50 border border-transparent rounded-xl transition-all text-center">
                            <Users className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                            <span className="text-sm font-medium block">Add Student</span>
                        </button>
                    </div>
                </div>
                    </div>
                {/* 146 Grid closing removed, placed after Analytics instead! wait no, 146 closes Quick Stats/Actions */}

                {/* ANALYTICS SECTION */}
                <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                    <h3 className="font-bold text-lg mb-6 text-neo-navy dark:text-white flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-neo-blue" />
                        Attendance Analytics (Last 7 Days)
                    </h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={analyticsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorAttendance" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#2b59c3" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#2b59c3" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <XAxis dataKey="date" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} domain={[0, 100]} />
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333333" opacity={0.1} />
                                <Tooltip 
                                    contentStyle={{ borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.9)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                    itemStyle={{ color: '#2b59c3', fontWeight: 'bold' }}
                                />
                                <Area type="monotone" dataKey="attendance" stroke="#2b59c3" strokeWidth={3} fillOpacity={1} fill="url(#colorAttendance)" activeDot={{ r: 6, strokeWidth: 0, fill: '#2b59c3' }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                </div> {/* CLOSES lg:col-span-2 space-y-6 */}

                {/* RIGHT COLUMN: LIVE ACTIVITY FEED */}
                <div className="lg:col-span-1">
                <div className="h-full bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border animate-fade-in-up flex flex-col" style={{ animationDelay: '0.2s', minHeight: '400px' }}>
                    <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-lg text-neo-navy dark:text-white flex items-center gap-2">
                        <div className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                        </div>
                        Live Activity Feed
                    </h3>
                    <span className="text-xs font-medium text-neo-subtext bg-neo-bg dark:bg-white/5 px-2 py-1 rounded-md">Today</span>
                </div>
                
                <div className="space-y-3 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                    {dashboardStats?.recent_activity?.length > 0 ? (
                        dashboardStats.recent_activity.map((activity, idx) => (
                            <div key={idx} className="flex items-start gap-3 p-3 bg-neo-bg dark:bg-white/5 rounded-xl border border-transparent hover:border-neo-border transition-colors">
                                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg shrink-0 mt-0.5">
                                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-neo-navy dark:text-white">
                                        <span className="font-bold">{activity.message.split(' ')[0]}</span> {activity.message.substring(activity.message.indexOf(' '))}
                                    </p>
                                    <div className="flex items-center gap-2 mt-1 text-xs text-neo-subtext">
                                        <Clock className="w-3 h-3" /> {activity.time}
                                        <span className="w-1 h-1 bg-neo-subtext/50 rounded-full"></span>
                                        <span>Period {activity.period}</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-8">
                            <div className="w-12 h-12 bg-neo-bg dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-3">
                                <AlertCircle className="w-6 h-6 text-neo-subtext" />
                            </div>
                            <p className="text-sm text-neo-subtext">No live attendance events recorded yet today.</p>
                        </div>
                    )}
                </div>
                </div>
            </div>
            </div>
            
        </div>
    );
};

export default FacultyDashboard;
