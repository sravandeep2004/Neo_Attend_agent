import { useState, useEffect } from 'react';
import { GraduationCap, Clock, AlertCircle, Calendar, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const StatCard = ({ title, value, label, icon: Icon, delay, color, loading }) => (
    <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.4 }}
        className="bg-neo-surface dark:bg-neo-dark-surface border border-neo-border dark:border-neo-dark-border p-6 rounded-2xl hover:border-green-500/30 dark:hover:border-green-500/50 hover:shadow-lg hover:shadow-green-500/5 transition-all duration-300 group relative overflow-hidden"
    >
        <div className="flex justify-between items-start mb-4 relative z-10">
            <div className={`w-12 h-12 rounded-xl bg-green-50 dark:bg-green-500/10 border border-green-100 dark:border-green-500/20 flex items-center justify-center text-green-600 dark:text-green-400 group-hover:scale-105 transition-transform duration-300`}>
                <Icon className="w-6 h-6" />
            </div>
        </div>

        <div>
            {loading ? (
                <div className="h-9 w-24 bg-neo-bg dark:bg-white/5 animate-pulse rounded-lg mb-1" />
            ) : (
                <h3 className="text-3xl font-bold text-neo-navy dark:text-white mb-1 tracking-tight transition-colors">{value}</h3>
            )}
            <p className="text-sm font-medium text-neo-subtext dark:text-neo-subtext group-hover:text-neo-text dark:group-hover:text-white transition-colors">{title}</p>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-neo-bg dark:bg-black/20 h-1.5 mt-5 rounded-full overflow-hidden relative z-10">
            <motion.div
                initial={{ width: 0 }}
                animate={{ width: loading ? '30%' : '75%' }}
                transition={{ delay: delay + 0.3, duration: 1 }}
                className={`h-full bg-green-500 ${loading ? 'animate-pulse opacity-50' : ''}`}
            />
        </div>
    </motion.div>
);

const StudentDashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    
    // Calendar State
    const [currentDate, setCurrentDate] = useState(new Date());
    const [calendarData, setCalendarData] = useState({});
    const [calendarLoading, setCalendarLoading] = useState(false);

    const studentId = 1; // Hardcoded for now - will be from authentication later

    useEffect(() => {
        const fetchCalendarData = async () => {
            setCalendarLoading(true);
            try {
                const year = currentDate.getFullYear();
                const month = currentDate.getMonth() + 1;
                const response = await axios.get(`${API_BASE}/student/${studentId}/attendance/calendar?year=${year}&month=${month}`);
                setCalendarData(response.data);
            } catch (error) {
                console.error("Error fetching calendar data:", error);
            } finally {
                setCalendarLoading(false);
            }
        };
        fetchCalendarData();
    }, [currentDate]);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await axios.get(`${API_BASE}/stats/student/${studentId}`);
                setStats(response.data);
            } catch (error) {
                console.error("Error fetching student stats:", error);
                alert("Failed to load dashboard. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neo-border dark:border-neo-dark-border pb-6 transition-colors">
                <div>
                    <div className="flex items-center space-x-2 text-green-600 dark:text-green-400 mb-2">
                        <GraduationCap className="w-5 h-5" />
                        <span className="text-sm font-bold uppercase tracking-wider">Student Portal</span>
                    </div>
                    <h2 className="text-3xl font-bold text-neo-navy dark:text-white tracking-tight transition-colors">
                        Welcome back, {stats?.student_name || 'Student'}!
                    </h2>
                    <p className="text-neo-subtext dark:text-neo-subtext mt-1 font-medium">
                        {stats ? `${stats.year}-Year ${stats.dept} • Section ${stats.section}` : 'Loading...'}
                    </p>
                </div>
                <div className="flex space-x-3">
                    <button className="flex items-center space-x-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-semibold transition shadow-md hover:shadow-lg transform hover:-translate-y-0.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Mark Self Attendance</span>
                    </button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
                <StatCard
                    title="Overall Attendance"
                    value={loading ? '...' : `${stats?.overall_attendance}%`}
                    icon={CheckCircle2}
                    delay={0.1}
                    loading={loading}
                />
                <StatCard
                    title="Classes Missed"
                    value={stats?.classes_missed?.toString() || '0'}
                    icon={AlertCircle}
                    delay={0.15}
                    loading={loading}
                />
                <StatCard
                    title="Classes Attended"
                    value={stats?.total_days?.toString() || '0'}
                    icon={Clock}
                    delay={0.2}
                    loading={loading}
                />
                <StatCard
                    title="Roll Number"
                    value={stats?.roll_no || '-'}
                    icon={Calendar}
                    delay={0.25}
                    loading={loading}
                />
            </div>

            {/* Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Weekly Schedule */}
                <div className="lg:col-span-2 bg-neo-surface dark:bg-neo-dark-surface border border-neo-border dark:border-neo-dark-border rounded-2xl p-6 min-h-[400px] flex flex-col shadow-sm transition-colors">
                    <h3 className="text-lg font-bold text-neo-navy dark:text-white mb-6">Today's Schedule</h3>

                    <div className="space-y-4">
                        {loading ? (
                            [1, 2, 3].map(i => (
                                <div key={i} className="flex items-center justify-between p-4 border border-neo-border dark:border-neo-dark-border/50 rounded-xl animate-pulse">
                                    <div className="flex-1 space-y-2">
                                        <div className="h-5 bg-neo-bg dark:bg-white/10 rounded w-1/3" />
                                        <div className="h-4 bg-neo-bg dark:bg-white/10 rounded w-1/2" />
                                    </div>
                                </div>
                            ))
                        ) : stats?.today_schedule?.length > 0 ? (
                            stats.today_schedule.map((cls, i) => (
                                <div key={i} className="flex items-center justify-between p-4 border border-neo-border dark:border-neo-dark-border/50 rounded-xl hover:bg-neo-bg dark:hover:bg-white/5 transition-colors">
                                    <div className="flex items-center space-x-4">
                                        <span className="text-sm font-mono text-neo-subtext bg-neo-bg dark:bg-white/5 px-2 py-1 rounded">{cls.time}</span>
                                        <div>
                                            <h4 className="font-bold text-neo-navy dark:text-white">{cls.subject}</h4>
                                            <p className="text-xs text-neo-subtext">{cls.room}</p>
                                        </div>
                                    </div>
                                    <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${
                                        cls.status === 'Active' 
                                            ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 animate-pulse'
                                            : cls.status === 'Finished'
                                                ? 'bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400'
                                                : cls.status === 'Free'
                                                    ? 'bg-transparent border border-gray-200 text-gray-400 dark:border-white/10'
                                                    : 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                                    }`}>
                                        {cls.status}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <div className="flex items-center justify-center py-10 text-neo-subtext">
                                <p>No classes scheduled for today</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Column */}
                <div className="flex flex-col gap-6">
                    {/* Live Status Box */}
                    <div className="bg-neo-surface dark:bg-neo-dark-surface border border-neo-border dark:border-neo-dark-border rounded-2xl p-5 flex flex-col shadow-sm transition-colors relative overflow-hidden">
                        <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-neo-navy dark:text-white transition-colors flex items-center gap-2">
                            <div className="relative flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                            </div>
                            Live Status
                        </h3>
                        <span className="text-xs font-medium text-neo-subtext bg-neo-bg dark:bg-white/5 px-2 py-1 rounded-md">Real-Time</span>
                    </div>

                    <div className="space-y-3 flex-1 overflow-y-auto pr-2 custom-scrollbar mt-2">
                        {loading ? (
                            <div className="animate-pulse flex items-center gap-3 p-3 bg-neo-bg dark:bg-white/5 rounded-xl">
                                <div className="w-8 h-8 rounded-lg bg-green-500/20"></div>
                                <div className="flex-1">
                                    <div className="h-4 bg-neo-bg dark:bg-white/10 rounded w-1/3 mb-2"></div>
                                    <div className="h-3 bg-neo-bg dark:bg-white/10 rounded w-1/2"></div>
                                </div>
                            </div>
                        ) : stats?.last_marked && stats.last_marked !== "No records found" ? (
                            <motion.div 
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="flex items-start gap-3 p-3 bg-neo-bg dark:bg-white/5 rounded-xl border border-transparent hover:border-neo-border transition-colors group"
                            >
                                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg shrink-0 mt-0.5 group-hover:bg-green-200 dark:group-hover:bg-green-800/40 transition-colors">
                                    <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
                                </div>
                                <div className="flex-1 text-left">
                                    <p className="text-sm font-medium text-neo-navy dark:text-white">
                                        <span className="font-bold">Marked present</span>
                                    </p>
                                     <div className="flex items-center gap-2 mt-1 text-xs text-neo-subtext">
                                         <Clock className="w-3 h-3" /> 
                                         {stats.last_marked.replace('Marked present at', '').trim()}
                                         {stats.last_marked_date && (
                                             <>
                                                 <span className="w-1 h-1 bg-neo-subtext/50 rounded-full"></span>
                                                 <span className={`font-medium ${stats.last_marked_date === 'Recorded Today' ? 'text-green-600 dark:text-green-400' : 'text-neo-navy/80 dark:text-white/80'}`}>
                                                     {stats.last_marked_date}
                                                 </span>
                                             </>
                                         )}
                                     </div>
                                </div>
                            </motion.div>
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

                {/* Compact Calendar Module (Mockup Parity) */}
                <div className="bg-white dark:bg-neo-dark-surface border border-gray-200 dark:border-neo-dark-border rounded-3xl p-6 shadow-sm transition-colors mt-6 w-full max-w-[360px] mx-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                            <div className="p-3 bg-neo-blue/10 dark:bg-neo-blue/20 rounded-2xl">
                                <Calendar className="w-5 h-5 text-neo-blue" />
                            </div>
                            <h3 className="text-sm sm:text-base font-extrabold text-[#1a2f4c] dark:text-white leading-tight">
                                Attendance <br/> History
                            </h3>
                        </div>
                        <div className="flex items-center gap-2 bg-white dark:bg-neo-dark-bg border border-gray-200 dark:border-white/10 rounded-full py-1.5 px-3 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.1)]">
                            <button 
                                onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))}
                                className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors text-gray-500 hover:text-neo-navy dark:hover:text-white"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="font-bold text-sm text-[#1a2f4c] dark:text-white min-w-[90px] text-center">
                                {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                            </span>
                            <button 
                                onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))}
                                className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors text-gray-500 hover:text-neo-navy dark:hover:text-white"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Grid */}
                    <div className="w-full">
                        {(() => {
                            const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
                            const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
                            let trailingDays = 42 - (firstDay + daysInMonth);
                            if (trailingDays >= 7 && (firstDay + daysInMonth) <= 35) {
                                trailingDays -= 7; // Keep 5 rows if perfectly matches, else force 6
                            }
                            
                            return (
                                <>
                                    <div className="grid grid-cols-7 gap-1.5 mb-2">
                                        {['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].map(day => (
                                            <div key={day} className="text-center font-bold text-xs text-gray-400 dark:text-gray-500 tracking-wider py-1">
                                                {day}
                                            </div>
                                        ))}
                                    </div>
                                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                                        {Array.from({ length: firstDay }).map((_, i) => (
                                            <div key={`empty-start-${i}`} className="p-2 border border-transparent"></div>
                                        ))}
                                        {Array.from({ length: daysInMonth }).map((_, i) => {
                                const day = i + 1;
                                const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                const isToday = dateStr === new Date().toISOString().split('T')[0];
                                const status = calendarData[dateStr];
                                
                                // Default "No Record" Layout
                                let bgClass = "bg-white dark:bg-neo-dark-bg border border-gray-100 dark:border-white/10";
                                let textClass = "text-[#1a2f4c] dark:text-white";
                                let dotClass = "opacity-0";

                                if (status === 'Present') {
                                    bgClass = "bg-[#f0faef] dark:bg-green-500/10 border border-[#d2ecd1] dark:border-green-500/20";
                                    dotClass = "bg-green-500 opacity-100";
                                } else if (status === 'Absent') {
                                    bgClass = "bg-[#fff0f0] dark:bg-red-500/10 border border-[#fed9d9] dark:border-red-500/20";
                                    dotClass = "bg-red-500 opacity-100";
                                }
                                
                                if (isToday) {
                                    bgClass += " ring-2 ring-blue-600 ring-offset-1 dark:ring-offset-neo-dark-bg border-blue-600";
                                }

                                return (
                                    <div 
                                        key={day} 
                                        className={`relative aspect-[4/5] rounded-[14px] flex items-center justify-center transition-all group hover:z-10 cursor-default shadow-sm ${bgClass}`}
                                    >
                                        <span className={`font-bold text-sm sm:text-base ${textClass}`}>{day}</span>
                                        {status && !calendarLoading && (
                                            <div className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 sm:w-[6px] sm:h-[6px] rounded-full transition-transform ${dotClass}`}></div>
                                        )}

                                        {/* Status Tooltip */}
                                        {status && !calendarLoading && (
                                            <div className="absolute opacity-0 group-hover:opacity-100 transition-opacity -top-10 bg-[#1a2f4c] dark:bg-white text-white dark:text-[#1a2f4c] text-[10px] uppercase font-bold px-3 py-1.5 rounded-lg shadow-xl pointer-events-none whitespace-nowrap z-50 transform scale-95 group-hover:scale-100">
                                                {status}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                            
                            {Array.from({ length: trailingDays }).map((_, i) => (
                                <div key={`empty-end-${i}`} className="p-2 border border-transparent"></div>
                            ))}
                        </div>
                        </>
                        );
                        })()}
                    </div>

                    {/* Legend */}
                    <div className="flex items-center justify-between mt-8 px-4 py-3 bg-white dark:bg-neo-dark-bg rounded-full border border-gray-200 dark:border-white/10 shadow-sm w-full">
                        <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full bg-green-500 shadow-sm shadow-green-500/20"></div>
                            <span className="text-[10px] sm:text-xs font-bold text-[#1a2f4c] dark:text-white uppercase tracking-wider">Present</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-sm shadow-red-500/20"></div>
                            <span className="text-[10px] sm:text-xs font-bold text-[#1a2f4c] dark:text-white uppercase tracking-wider">Absent</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full border-[1.5px] border-gray-300 dark:border-white/30 bg-transparent"></div>
                            <span className="text-[10px] sm:text-xs font-bold text-[#1a2f4c] dark:text-white uppercase tracking-wider">No Record</span>
                        </div>
                    </div>
                </div>
                </div>
            </div>
        </div>
    );
};

export default StudentDashboard;
