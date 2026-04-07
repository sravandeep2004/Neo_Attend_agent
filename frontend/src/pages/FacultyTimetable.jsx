import FacultyHeader from '../components/FacultyHeader';
import { Calendar, Clock } from 'lucide-react';

const FacultyTimetable = () => {
    return (
        <div>
            <FacultyHeader />
            <div className="bg-neo-surface dark:bg-neo-dark-surface p-8 rounded-2xl border border-neo-border dark:border-neo-dark-border shadow-sm text-center py-20 animate-fade-in-up">
                <div className="w-16 h-16 bg-neo-blue/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Calendar className="w-8 h-8 text-neo-blue" />
                </div>
                <h2 className="text-2xl font-bold text-neo-navy dark:text-white mb-2">Class Timetable</h2>
                <p className="text-neo-subtext max-w-md mx-auto">
                    The weekly schedule for this class will appear here. This module is currently under development.
                </p>
                <div className="mt-8 flex justify-center gap-4">
                    <div className="px-4 py-3 bg-neo-bg dark:bg-white/5 rounded-xl border border-neo-border dark:border-white/10 flex items-center gap-3">
                        <Clock className="w-5 h-5 text-neo-blue" />
                        <div className="text-left">
                            <p className="text-xs text-neo-subtext">Current Period</p>
                            <p className="font-bold text-neo-navy dark:text-white">--:--</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FacultyTimetable;
