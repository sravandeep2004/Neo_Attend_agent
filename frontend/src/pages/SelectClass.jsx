import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, ArrowRight, Layers, Users, BookOpen } from 'lucide-react';
import axios from 'axios';

const SelectClass = () => {
    const navigate = useNavigate();
    const [hierarchy, setHierarchy] = useState({});
    const [searchParams] = useSearchParams();
    const mode = searchParams.get('mode') || 'classroom'; // 'classroom' or 'dashboard'

    // Selection States
    const [year, setYear] = useState('');
    const [dept, setDept] = useState('');
    const [section, setSection] = useState('');
    const [subject, setSubject] = useState('');

    useEffect(() => {
        // Fetch hierarchy from API
        axios.get('http://localhost:5000/api/class-hierarchy')
            .then(res => {
                setHierarchy(res.data);
                // setLoading(false); // setLoading is not defined in original code, but was in the snippet I saw? Wait, looking at line 26 it says setLoading(false) but state not defined.
                // I should verify if setLoading exists.
            })
            .catch(err => {
                console.error("Failed to load hierarchy", err);
                alert("Failed to load class hierarchy. Please check your connection.");
                // setLoading(false);
            });
    }, []);

    // Derived lists
    const years = Object.keys(hierarchy).sort();
    const depts = year ? Object.keys(hierarchy[year] || {}).sort() : [];
    const sections = dept ? (hierarchy[year]?.[dept] || []).sort() : [];

    // Demo topics
    const subjects = ['Compiler Design', 'Computer Networks', 'Project Lab', 'Mentoring', 'DBMS'];

    const handleStart = () => {
        if (mode === 'dashboard') {
            // Go to Faculty Dashboard
            if (year && dept && section) {
                localStorage.setItem('facultyClass', JSON.stringify({ year, dept, section }));
                navigate('/faculty', { state: { year, dept, section } });
            }
        } else {
            // Go to Classroom
            if (year && dept && section && subject) {
                navigate('/classroom', { state: { year, dept, section, subject } });
            }
        }
    };

    const isReady = mode === 'dashboard' ? (year && dept && section) : (year && dept && section && subject);

    const handleLogout = () => {
        localStorage.clear();
        navigate('/');
    };

    return (
        <div className="min-h-screen bg-neo-navy flex items-center justify-center p-4 md:p-6 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neo-blue/20 via-neo-navy to-black relative">

            {/* Minimal Header */}
            <div className="absolute top-6 left-6 flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-neo-blue to-neo-cyan rounded-xl flex items-center justify-center shadow-lg shadow-neo-blue/20">
                    <span className="text-white font-bold text-xl">N</span>
                </div>
                <span className="text-white font-bold text-xl tracking-tight hidden md:block">NeoAttend</span>
            </div>

            <button
                onClick={handleLogout}
                className="absolute top-6 right-6 flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-full text-white/80 hover:text-white transition-all backdrop-blur-sm border border-white/5"
            >
                <span className="text-sm font-medium hidden md:block">Sign Out</span>
                <ArrowRight className="w-4 h-4 rotate-180" />
            </button>

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="w-full max-w-lg bg-neo-surface dark:bg-neo-dark-surface/90 backdrop-blur-xl border border-neo-border dark:border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden"
            >
                {/* Decorative Background Elements */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-neo-blue/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

                <h2 className="text-2xl md:text-3xl font-bold text-neo-navy dark:text-white mb-2 text-center relative z-10">
                    {mode === 'dashboard' ? 'Select Class' : 'Enter Classroom'}
                </h2>
                <p className="text-center text-neo-subtext mb-8 relative z-10 text-sm md:text-base">Select the class you are about to enter</p>

                <div className="space-y-6 relative z-10">
                    {/* Year Selection */}
                    <div className="space-y-2">
                        <label className="text-sm font-semibold text-neo-navy dark:text-white flex items-center gap-2">
                            <Layers className="w-4 h-4 text-neo-blue" /> Year Level
                        </label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {years.map(y => (
                                <button
                                    key={y}
                                    onClick={() => { setYear(y); setDept(''); setSection(''); }}
                                    className={`py-3 md:py-4 rounded-xl border transition-all text-sm font-bold ${year === y
                                        ? 'bg-neo-blue text-white border-neo-blue shadow-lg shadow-neo-blue/30 scale-105'
                                        : 'bg-neo-bg dark:bg-white/5 border-transparent text-neo-subtext hover:border-neo-blue/30 hover:bg-white/10'
                                        }`}
                                >
                                    {y}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Department Selection */}
                    <div className={`space-y-2 transition-all duration-300 ${!year ? 'opacity-50 pointer-events-none grayscale' : 'opacity-100'}`}>
                        <label className="text-sm font-semibold text-neo-navy dark:text-white flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-neo-cyan" /> Department
                        </label>
                        <select
                            value={dept}
                            onChange={(e) => { setDept(e.target.value); setSection(''); }}
                            className="w-full bg-neo-bg dark:bg-black/20 border border-neo-border dark:border-white/10 rounded-xl px-4 py-3.5 text-neo-navy dark:text-white focus:outline-none focus:border-neo-blue transition-colors appearance-none cursor-pointer"
                        >
                            <option value="">Select Department</option>
                            {depts.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>

                    {/* Section Selection */}
                    <div className={`space-y-2 transition-all duration-300 ${!dept ? 'opacity-50 pointer-events-none grayscale' : 'opacity-100'}`}>
                        <label className="text-sm font-semibold text-neo-navy dark:text-white flex items-center gap-2">
                            <Users className="w-4 h-4 text-purple-400" /> Section
                        </label>
                        <div className="flex flex-wrap gap-3">
                            {sections.map(s => (
                                <button
                                    key={s}
                                    onClick={() => setSection(s)}
                                    className={`w-12 h-12 md:w-14 md:h-14 rounded-xl border transition-all flex items-center justify-center font-bold text-lg ${section === s
                                        ? 'bg-purple-600 text-white border-purple-600 shadow-lg shadow-purple-600/30 scale-110'
                                        : 'bg-neo-bg dark:bg-white/5 border-transparent text-neo-subtext hover:border-purple-500/30 hover:bg-white/10'
                                        }`}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Subject (Only if NOT dashboard mode) */}
                    {mode !== 'dashboard' && (
                        <div className={`space-y-2 transition-all duration-300 ${!section ? 'opacity-50 pointer-events-none grayscale' : 'opacity-100'}`}>
                            <label className="text-sm font-semibold text-neo-navy dark:text-white flex items-center gap-2">
                                <BookOpen className="w-4 h-4 text-neo-blue" /> Subject
                            </label>
                            <select
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                className="w-full bg-neo-bg dark:bg-black/20 border border-neo-border dark:border-white/10 rounded-xl px-4 py-3.5 text-neo-navy dark:text-white focus:outline-none focus:border-neo-blue transition-colors appearance-none"
                            >
                                <option value="">Select Subject</option>
                                {subjects.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                            </select>
                        </div>
                    )}

                    {/* Submit Action */}
                    <button
                        onClick={handleStart}
                        disabled={!isReady}
                        className={`w-full py-4 mt-8 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all duration-300 ${isReady
                            ? 'bg-gradient-to-r from-neo-blue to-neo-cyan text-white shadow-xl shadow-neo-blue/30 hover:shadow-neo-blue/50 transform hover:-translate-y-1'
                            : 'bg-gray-100 dark:bg-white/5 text-gray-400 dark:text-white/20 cursor-not-allowed'
                            }`}
                    >
                        <span>Enter Classroom</span>
                        <ArrowRight className={`w-5 h-5 ${isReady ? 'animate-pulse' : ''}`} />
                    </button>

                    <button onClick={() => navigate(-1)} className="w-full py-2 text-sm text-neo-subtext hover:text-neo-navy dark:hover:text-white transition-colors">
                        Cancel
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default SelectClass;
