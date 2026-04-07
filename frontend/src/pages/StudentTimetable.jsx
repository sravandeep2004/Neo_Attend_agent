import { useState, useEffect } from 'react';
import { Calendar, Clock } from 'lucide-react';
import axios from 'axios';
import { motion } from 'framer-motion';

const API_BASE = 'http://localhost:5000/api';

const StudentTimetable = () => {
    const [timetable, setTimetable] = useState(null);
    const [loading, setLoading] = useState(true);
    const studentId = 1; // Hardcoded auth for demo

    useEffect(() => {
        const fetchTimetable = async () => {
            try {
                const res = await axios.get(`${API_BASE}/student/${studentId}/timetable`);
                setTimetable(res.data);
            } catch (err) {
                console.error("Failed to load timetable", err);
            } finally {
                setLoading(false);
            }
        };
        fetchTimetable();
    }, []);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neo-blue"></div>
            </div>
        );
    }

    if (!timetable || timetable.length === 0 || !timetable.structure) {
        return (
            <div className="bg-neo-surface dark:bg-neo-dark-surface p-8 rounded-2xl border border-neo-border dark:border-neo-dark-border text-center">
                <Calendar className="w-12 h-12 mx-auto text-neo-subtext mb-4 opacity-50" />
                <h3 className="text-xl font-bold mb-2">No Timetable Found</h3>
                <p className="text-neo-subtext">Your class timetable has not been uploaded yet.</p>
            </div>
        );
    }

    const { structure, weekly } = timetable;

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex items-center space-x-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-neo-blue/10 flex items-center justify-center text-neo-blue">
                    <Calendar className="w-5 h-5" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-neo-navy dark:text-white">Weekly Schedule</h2>
                    <p className="text-sm font-medium text-neo-subtext">View your complete class timetable</p>
                </div>
            </div>

            <div className="bg-neo-surface dark:bg-neo-dark-surface border border-neo-border dark:border-neo-dark-border rounded-2xl p-6 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left whitespace-nowrap">
                        <thead className="bg-neo-bg dark:bg-white/5 border-b border-neo-border dark:border-white/10">
                            <tr>
                                <th className="p-4 rounded-tl-xl font-bold text-neo-subtext w-32">Day</th>
                                {structure.map((period) => (
                                    <th key={period.num} className="p-4 text-center">
                                        <div className="font-bold text-neo-navy dark:text-white">{period.type === 'Lunch' ? 'LUNCH' : `Period ${period.num}`}</div>
                                        <div className="text-xs font-mono text-neo-subtext mt-1 flex items-center justify-center gap-1">
                                            <Clock className="w-3 h-3" /> {period.time.split(' - ')[0]}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neo-border dark:divide-white/5">
                            {weekly.map((dayData, idx) => (
                                <motion.tr 
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: idx * 0.05 }}
                                    key={dayData.day} 
                                    className="hover:bg-neo-bg/50 dark:hover:bg-white/5 transition-colors"
                                >
                                    <td className="p-4 font-bold text-neo-navy dark:text-white">
                                        {dayData.day}
                                    </td>
                                    {dayData.schedule.map((slot, sIdx) => {
                                        const isLunch = slot.type === 'Lunch';
                                        const isFree = slot.subject === '-';
                                        
                                        return (
                                            <td key={sIdx} className="p-3 text-center">
                                                <div className={`p-3 rounded-xl border flex items-center justify-center min-h-[60px] transition-transform hover:scale-105 ${
                                                    isLunch 
                                                        ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800/30 text-amber-700 dark:text-amber-400 font-bold tracking-widest'
                                                        : isFree
                                                            ? 'bg-gray-50 dark:bg-white/5 border-transparent text-neo-subtext italic'
                                                            : 'bg-blue-50/50 dark:bg-neo-blue/5 border-blue-100 dark:border-neo-blue/20 text-blue-700 dark:text-blue-300 font-semibold shadow-sm'
                                                }`}>
                                                    {slot.subject}
                                                </div>
                                            </td>
                                        );
                                    })}
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default StudentTimetable;
