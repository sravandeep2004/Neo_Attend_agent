import { useNavigate } from 'react-router-dom';
import { Users, RefreshCw } from 'lucide-react';

const FacultyHeader = () => {
    const navigate = useNavigate();
    const classContext = JSON.parse(localStorage.getItem('facultyClass') || '{}');
    const { year, dept, section } = classContext;

    if (!year || !dept || !section) return null;

    return (
        <div className="bg-gradient-to-r from-neo-navy to-neo-blue p-6 rounded-2xl shadow-lg flex flex-col md:flex-row items-center justify-between text-white relative overflow-hidden mb-6">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

            <div className="relative z-10 flex items-center gap-4">
                <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold">{dept} - Section {section}</h1>
                    <p className="text-white/70 text-sm font-medium">{year} Year Student Management</p>
                </div>
            </div>

            <div className="relative z-10 mt-4 md:mt-0 flex gap-3">
                <button
                    onClick={() => navigate('/select-class?mode=dashboard')}
                    className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors backdrop-blur-sm"
                >
                    <RefreshCw className="w-4 h-4" /> Switch Class
                </button>
            </div>
        </div>
    );
};

export default FacultyHeader;
