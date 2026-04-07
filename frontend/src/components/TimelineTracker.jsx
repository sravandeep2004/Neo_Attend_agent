import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Clock, Coffee, Check, ChevronRight } from 'lucide-react';

const TimelineTracker = ({ selectedPeriod, onPeriodSelect }) => {
    const [periods, setPeriods] = useState([]);
    const [loading, setLoading] = useState(true);
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        axios.get('http://localhost:5000/api/admin/timetable/grid')
            .then(res => {
                const sorted = res.data.sort((a, b) => a.period_num - b.period_num);
                setPeriods(sorted);
                setLoading(false);
            })
            .catch(err => {
                console.error("Timeline error", err);
                setLoading(false);
            });
    }, []);

    // Update time every 10 seconds
    useEffect(() => {
        const interval = setInterval(() => setNow(new Date()), 10000);
        return () => clearInterval(interval);
    }, []);

    const parseTime = (timeStr) => {
        if (!timeStr) return 0;
        const [h, m] = timeStr.split(':').map(Number);
        return h * 60 + m;
    };

    const getPeriodState = (p) => {
        const currentMin = now.getHours() * 60 + now.getMinutes();
        const start = parseTime(p.start_raw);
        const end = parseTime(p.end_raw);
        const duration = end - start;

        if (currentMin >= end) return { status: 'completed', progress: 100 };
        if (currentMin < start) return { status: 'upcoming', progress: 0 };

        const elapsed = currentMin - start;
        const percent = Math.min(100, Math.max(0, (elapsed / duration) * 100));
        return { status: 'active', progress: percent };
    };

    // Find active period for label (safe lookup before early return)
    const activePeriod = periods.length > 0 ? periods.find(p => {
        const s = getPeriodState(p);
        return s.status === 'active';
    }) : undefined;

    // Initialize Default Period logic
    useEffect(() => {
        if (!selectedPeriod && periods.length > 0 && onPeriodSelect) {
            if (activePeriod && activePeriod.type !== 'Lunch') {
                onPeriodSelect(`Period ${activePeriod.period_num}`);
            } else {
                // Fallback if before/after school or during lunch
                onPeriodSelect('Period 1');
            }
        }
    }, [activePeriod, periods, selectedPeriod, onPeriodSelect]);

    if (loading || periods.length === 0) return null;

    return (
        <div className="w-full bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border shadow-sm mb-6 animate-fade-in-up overflow-hidden">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-bold text-neo-navy dark:text-white flex items-center gap-2">
                        <Clock className="w-5 h-5 text-neo-blue" /> Live Schedule
                    </h3>
                    <p className="text-sm text-neo-subtext">
                        {activePeriod ? `Now: ${activePeriod.label}` : 'No active session'}
                    </p>
                </div>
                <div className="text-xs font-mono text-neo-subtext bg-neo-bg dark:bg-white/5 px-2 py-1 rounded">
                    {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
            </div>

            {/* Arrow Container - Scrollable on Mobile */}
            <div className="w-full overflow-x-auto pb-2 scrollbar-hide">
                <div className="flex bg-neo-surface min-w-[700px] md:min-w-0 md:w-full h-16 filter drop-shadow-sm pr-4 md:pr-0">
                    {periods.map((p, index) => {
                        const { status, progress } = getPeriodState(p);
                        const isLunch = p.type === 'Lunch';
                        const isLast = index === periods.length - 1;
                        const isActive = status === 'active';
                        const isCompleted = status === 'completed';

                        const statusName = `Period ${p.period_num}`;
                        const isSelected = selectedPeriod === statusName;

                        // --- COLORS ---
                        // Base (Future/Empty): Blue Gradient
                        let bgBase = 'bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/10 dark:to-blue-800/10 border-r border-white/20';
                        if (isSelected && !isLunch) {
                            bgBase = 'bg-gradient-to-r from-blue-200 to-blue-300 dark:from-blue-700/60 dark:to-blue-800/60 border-r border-blue-400';
                        }

                        // Fill (Live/Completed): SOLID GREEN / Orange Gradient
                        let bgFill = isLunch
                            ? 'bg-gradient-to-r from-orange-400 to-red-500' // Orange -> Red
                            : isSelected 
                                ? 'bg-neo-blue shadow-[inset_0_2px_4px_rgba(255,255,255,0.3)]' 
                                : 'bg-green-500 shadow-[inset_0_2px_4px_rgba(255,255,255,0.3)]'; // Solid Green with inset highlight

                        // Text Styling (High Contrast)
                        const isDarkBg = (isCompleted || (isActive && progress > 40) || isSelected);

                        const textColor = isDarkBg
                            ? 'text-white drop-shadow-md'
                            : 'text-neo-blue dark:text-blue-200';

                        const subTextColor = isDarkBg
                            ? 'text-white/95 drop-shadow-sm'
                            : 'text-neo-blue/80 dark:text-blue-200/80';

                        // Clip Path
                        const clipStyle = {
                            clipPath: index === 0
                                ? `polygon(0% 0%, calc(100% - 15px) 0%, 100% 50%, calc(100% - 15px) 100%, 0% 100%)`
                                : isLast
                                    ? `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 15px 50%)`
                                    : `polygon(0% 0%, calc(100% - 15px) 0%, 100% 50%, calc(100% - 15px) 100%, 0% 100%, 15px 50%)`
                        };

                        return (
                            <div
                                key={p.period_num}
                                onClick={() => !isLunch && onPeriodSelect && onPeriodSelect(statusName)}
                                className={`relative flex-1 h-full first:ml-0 -ml-[14px] transition-all duration-300 ${bgBase} min-w-[90px] md:min-w-0 ${!isLunch ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-lg hover:z-20 z-10' : 'cursor-not-allowed z-0'}`}
                                style={clipStyle}
                            >
                                {/* Progress Fill */}
                                <motion.div
                                    className={`absolute top-0 left-0 h-full ${bgFill}`}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progress}%` }}
                                    transition={{ duration: 1 }}
                                    style={{ zIndex: 0 }}
                                />

                                {/* Content Layer */}
                                <div className="absolute inset-0 flex flex-col items-center justify-center z-10 px-4">
                                    <span className={`text-[10px] md:text-sm font-extrabold uppercase truncate w-full text-center tracking-wider px-1 transition-colors duration-300 ${textColor}`}>
                                        {isLunch ? "LUNCH" : p.label}
                                    </span>
                                    <span className={`text-[11px] font-mono font-bold transition-colors duration-300 mt-0.5 ${subTextColor}`}>
                                        {isLunch ? `${p.start_raw} - ${p.end_raw}` : p.start_raw}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="flex justify-between mt-2 text-[10px] text-neo-subtext px-1">
                <span>Start: {periods[0]?.start_raw}</span>
                <span>End: {periods[periods.length - 1]?.end_raw}</span>
            </div>
        </div>
    );
};

export default TimelineTracker;
