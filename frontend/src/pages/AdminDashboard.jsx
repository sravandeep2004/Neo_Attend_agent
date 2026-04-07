import { useState, useEffect } from 'react';
import { Users, BookOpen, Clock, Activity, Plus, Trash2, Calendar as CalendarIcon, Table, Settings, Save, Edit2, RotateCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const StatCard = ({ title, value, label, icon: Icon, delay, trend, loading }) => (
    <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.4 }}
        className="bg-neo-surface dark:bg-neo-dark-surface border border-neo-border dark:border-neo-dark-border p-6 rounded-2xl hover:border-neo-blue/30 dark:hover:border-neo-blue/50 hover:shadow-lg hover:shadow-neo-blue/5 transition-all duration-300 group relative overflow-hidden"
    >
        <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="w-12 h-12 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 flex items-center justify-center text-neo-blue group-hover:bg-neo-blue group-hover:text-white transition-all duration-300">
                <Icon className="w-6 h-6" />
            </div>
            {trend !== undefined && !loading && (
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${trend > 0 ? 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-neo-red/10 dark:text-neo-red'}`}>
                    {trend > 0 ? '+' : ''}{trend}%
                </span>
            )}
        </div>
        <div>
            {loading ? (
                <div className="h-9 w-24 bg-neo-bg dark:bg-white/5 animate-pulse rounded-lg mb-1" />
            ) : (
                <h3 className="text-3xl font-bold text-neo-navy dark:text-white mb-1 tracking-tight transition-colors">{value}</h3>
            )}
            <p className="text-sm font-medium text-neo-subtext dark:text-neo-subtext group-hover:text-neo-text dark:group-hover:text-white transition-colors">{title}</p>
        </div>
        <div className="w-full bg-neo-bg dark:bg-black/20 h-1.5 mt-5 rounded-full overflow-hidden relative z-10">
            <motion.div
                initial={{ width: 0 }}
                animate={{ width: loading ? '30%' : '75%' }}
                transition={{ delay: delay + 0.3, duration: 1 }}
                className={`h-full bg-neo-blue ${loading ? 'animate-pulse opacity-50' : ''}`}
            />
        </div>
    </motion.div>
);

const OverviewTab = ({ stats, loading }) => (
    <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Total Students" value={stats?.total_students?.toLocaleString() || '0'} icon={Users} delay={0.1} loading={loading} />
            <StatCard title="Active Faculty" value={stats?.active_faculty?.toLocaleString() || '0'} icon={BookOpen} delay={0.15} loading={loading} />
            <StatCard title="Attendance Rate" value={loading ? '...' : `${stats?.attendance_rate}%`} icon={Activity} delay={0.2} loading={loading} />
            <StatCard title="System Uptime" value={stats?.system_uptime || '99.9%'} icon={Clock} delay={0.25} loading={loading} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-neo-surface dark:bg-neo-dark-surface border border-neo-border dark:border-neo-dark-border rounded-2xl p-6 min-h-[400px] flex flex-col shadow-sm transition-colors">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-neo-navy dark:text-white transition-colors">Attendance Analytics</h3>
                    <select className="bg-neo-bg dark:bg-neo-dark-bg border border-neo-border dark:border-neo-dark-border text-neo-text dark:text-white text-sm rounded-lg px-3 py-1 outline-none"><option>Last 7 Days</option></select>
                </div>
                <div className="flex-1 border border-dashed border-neo-border dark:border-neo-dark-border/30 rounded-xl flex items-center justify-center bg-neo-bg/50 dark:bg-black/20 transition-colors">
                    <span className="text-neo-subtext font-medium">Interactive Graph Component Placeholder</span>
                </div>
            </div>
            <div className="bg-neo-surface dark:bg-neo-dark-surface border border-neo-border dark:border-neo-dark-border rounded-2xl p-6 min-h-[400px] flex flex-col shadow-sm transition-colors">
                <h3 className="text-lg font-bold text-neo-navy dark:text-white mb-4 transition-colors">Recent Activity</h3>
                <div className="space-y-4">
                    {loading ? [1, 2, 3].map(i => <div key={i} className="h-10 bg-neo-bg dark:bg-white/10 animate-pulse rounded-lg" />) : stats?.recent_activity?.length > 0 ? stats.recent_activity.map((act, i) => (
                        <div key={i} className="flex items-start space-x-3 pb-4 border-b border-neo-border dark:border-neo-dark-border/50">
                            <div className="w-2.5 h-2.5 mt-2 rounded-full bg-neo-blue shadow-[0_0_8px_rgba(43,89,195,0.4)] animate-pulse" />
                            <div className="flex-1 overflow-hidden">
                                <p className="text-sm text-neo-text dark:text-neo-dark-text truncate">Student <span className="font-bold text-neo-navy dark:text-white">{act.name}</span> detected.</p>
                                <p className="text-xs text-neo-subtext font-mono mt-0.5">{act.time} • {act.year}-{act.dept}-{act.section}</p>
                            </div>
                        </div>
                    )) : <div className="text-center py-10 opacity-50"><p>No activity today</p></div>}
                </div>
            </div>
        </div>
    </div>
);

const FacultyTab = () => {
    const [faculty, setFaculty] = useState([]);
    const [newFaculty, setNewFaculty] = useState({ name: '', email: '', password: '' });
    const [editingId, setEditingId] = useState(null);

    const fetchFaculty = async () => {
        try { const res = await axios.get(`${API_BASE}/admin/faculty`); setFaculty(res.data); } catch (err) { console.error(err); }
    };
    useEffect(() => { fetchFaculty(); }, []);

    const handleEdit = (f) => {
        setEditingId(f.id);
        setNewFaculty({ name: f.name, email: f.email, password: f.password || '' });
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setNewFaculty({ name: '', email: '', password: '' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (editingId) {
            try {
                await axios.put(`${API_BASE}/admin/faculty/${editingId}`, newFaculty);
                alert("Faculty updated!");
                handleCancelEdit();
                fetchFaculty();
            } catch (err) {
                alert("Error updating faculty: " + (err.response?.data?.error || err.message));
            }
            return;
        }

        try {
            await axios.post(`${API_BASE}/admin/faculty`, newFaculty);
            alert("Faculty added!");
            setNewFaculty({ name: '', email: '', password: '' });
            fetchFaculty();
        } catch (err) {
            alert("Error adding faculty");
        }
    };

    const handleDelete = async (id) => {
        if (!confirm("Are you sure?")) return;
        try { await axios.delete(`${API_BASE}/admin/faculty/${id}`); fetchFaculty(); alert("Faculty deleted!"); } catch (err) { alert("Error deleting"); }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border">
                <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white flex items-center justify-between">
                    <span className="flex items-center gap-2">
                        {editingId ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        {editingId ? 'Edit Faculty' : 'Add Faculty'}
                    </span>
                    {editingId && (
                        <button onClick={handleCancelEdit} className="text-xs text-neo-red flex items-center gap-1 hover:underline">
                            <RotateCcw className="w-3 h-3" /> Cancel
                        </button>
                    )}
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input placeholder="Name" value={newFaculty.name} onChange={e => setNewFaculty({ ...newFaculty, name: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 dark:text-white" required />
                    <input type="email" placeholder="Email" value={newFaculty.email} onChange={e => setNewFaculty({ ...newFaculty, email: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 dark:text-white" required />
                    <input placeholder={editingId ? "New Password (Optional)" : "Password"} value={newFaculty.password} onChange={e => setNewFaculty({ ...newFaculty, password: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 dark:text-white" required={!editingId} />
                    <button type="submit" className={`w-full py-3 text-white font-bold rounded-xl hover:opacity-90 transition ${editingId ? 'bg-neo-blue' : 'bg-neo-blue'}`}>
                        {editingId ? 'Update Faculty' : 'Create Faculty'}
                    </button>
                </form>
            </div>
            <div className="lg:col-span-2 bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border">
                <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white">Registered Faculty</h3>
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                    {faculty.map(f => (
                        <div key={f.id} className="flex justify-between items-center p-3 bg-neo-bg dark:bg-white/5 rounded-xl border border-transparent hover:border-neo-border dark:hover:border-white/10 transition-colors">
                            <div><p className="font-bold dark:text-white">{f.name}</p><p className="text-xs text-neo-subtext">{f.email}</p></div>
                            <div className="flex gap-2">
                                <button onClick={() => handleEdit(f)} className="p-2 text-neo-blue hover:bg-neo-blue/10 rounded-lg transition-colors"><Edit2 className="w-4 h-4" /></button>
                                <button onClick={() => handleDelete(f.id)} className="p-2 text-neo-red hover:bg-neo-red/10 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const ClassesTab = () => {
    const [classes, setClasses] = useState([]);
    const [newClass, setNewClass] = useState({ year: '1', dept: '', section: '' });



    const fetchClasses = async () => {
        try { const res = await axios.get(`${API_BASE}/admin/classes`); setClasses(res.data); } catch (err) { console.error(err); }
    };
    useEffect(() => { fetchClasses(); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try { await axios.post(`${API_BASE}/admin/classes`, newClass); alert("Class added!"); setNewClass({ year: '1', dept: '', section: '' }); fetchClasses(); } catch (err) { alert("Error adding class"); }
    };
    const handleDelete = async (id) => {
        if (!confirm("Delete class?")) return;
        try { await axios.delete(`${API_BASE}/admin/classes/${id}`); fetchClasses(); alert("Class deleted"); } catch (err) { alert("Error deleting"); }
    };
    const handleSeed = async () => {
        if (confirm("Auto-fill standard classes?")) { await axios.post(`${API_BASE}/admin/classes/seed`); fetchClasses(); alert("Classes seeded!"); }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border">
                <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white flex items-center gap-2"><Plus className="w-4 h-4" /> Add Class</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <select value={newClass.year} onChange={e => setNewClass({ ...newClass, year: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 dark:text-white">
                        <option value="1">1st Year</option><option value="2">2nd Year</option><option value="3">3rd Year</option><option value="4">4th Year</option>
                    </select>
                    <input list="depts" placeholder="Department (e.g. CSE)" value={newClass.dept} onChange={e => setNewClass({ ...newClass, dept: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 dark:text-white" required />
                    <datalist id="depts"><option value="CSE" /><option value="ECE" /><option value="EEE" /><option value="IT" /></datalist>
                    <input list="sects" placeholder="Section (e.g. A)" value={newClass.section} onChange={e => setNewClass({ ...newClass, section: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 dark:text-white" required />
                    <datalist id="sects"><option value="A" /><option value="B" /><option value="C" /><option value="D" /></datalist>
                    <button type="submit" className="w-full py-3 bg-neo-green text-white font-bold rounded-xl bg-[#28a745] hover:opacity-90">Add Class</button>
                    <button type="button" onClick={handleSeed} className="w-full py-3 bg-neo-blue text-white font-bold rounded-xl hover:opacity-90">Auto-Fill Standard</button>
                </form>
            </div>
            <div className="lg:col-span-2 bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border">
                <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white">Active Classes</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-[500px] overflow-y-auto">
                    {classes.map(c => (
                        <div key={c.id} className="flex justify-between items-center p-3 bg-neo-bg dark:bg-white/5 rounded-xl border border-transparent hover:border-neo-border">
                            <span className="font-semibold text-sm dark:text-white">{c.year}-{c.dept}-{c.section}</span>
                            <button onClick={() => handleDelete(c.id)} className="text-neo-red hover:bg-neo-red/10 p-1 rounded"><Trash2 className="w-3 h-3" /></button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const CalendarTab = () => {
    const [events, setEvents] = useState([]);
    const [newEvent, setNewEvent] = useState({ date: '', day_type: 'Holiday', description: '' });



    const fetchEvents = async () => { const res = await axios.get(`${API_BASE}/admin/calendar`); setEvents(res.data); };
    useEffect(() => { fetchEvents(); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try { await axios.post(`${API_BASE}/admin/calendar`, newEvent); alert("Event saved!"); setNewEvent({ date: '', day_type: 'Holiday', description: '' }); fetchEvents(); } catch (err) { alert("Error"); }
    };
    const handleDelete = async (date) => { try { await axios.delete(`${API_BASE}/admin/calendar/${date}`); fetchEvents(); alert("Event deleted"); } catch (err) { alert("Error"); } };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border">
                <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white">Add Event</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <input type="date" value={newEvent.date} onChange={e => setNewEvent({ ...newEvent, date: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 dark:text-white" required />
                    <select value={newEvent.day_type} onChange={e => setNewEvent({ ...newEvent, day_type: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 dark:text-white">
                        <option value="Holiday">Holiday</option><option value="Exam">Exam</option><option value="Event">Event</option>
                    </select>
                    <input placeholder="Description" value={newEvent.description} onChange={e => setNewEvent({ ...newEvent, description: e.target.value })} className="w-full p-3 rounded-xl bg-neo-bg dark:bg-white/5 border border-neo-border dark:border-white/10 dark:text-white" />
                    <button type="submit" className="w-full py-3 bg-neo-blue text-white font-bold rounded-xl hover:opacity-90">Save Event</button>
                </form>
            </div>
            <div className="lg:col-span-2 bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border">
                <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white">Upcoming Events</h3>
                <div className="space-y-2">
                    {events.map(e => (
                        <div key={e.date} className="flex justify-between items-center p-3 bg-neo-bg dark:bg-white/5 rounded-xl">
                            <div><p className="font-bold dark:text-white">{e.description}</p><p className="text-xs text-neo-subtext">{e.date} • {e.day_type}</p></div>
                            <button onClick={() => handleDelete(e.date)} className="text-neo-red"><Trash2 className="w-4 h-4" /></button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const TimetableTab = () => {
    // Config State
    const [config, setConfig] = useState({ start_time: '09:20', end_time: '16:00', duration: 50, lunch_start: '12:40', lunch_end: '13:30' });
    // Editor State
    const [classes, setClasses] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState('');
    const [grid, setGrid] = useState([]);
    const [subjects, setSubjects] = useState({}); // Key: "day_period", Value: Subject



    const fetchClasses = async () => { const res = await axios.get(`${API_BASE}/admin/classes`); setClasses(res.data); };
    const fetchGrid = async () => { const res = await axios.get(`${API_BASE}/admin/timetable/grid`); setGrid(res.data); };

    useEffect(() => { fetchClasses(); fetchGrid(); }, []);

    const fetchClassTimetable = async (cid) => {
        if (!cid) return;
        const res = await axios.get(`${API_BASE}/admin/timetable/class`, { params: { class_id: cid } });
        const map = {};
        res.data.forEach(r => { map[`${r.day_of_week}_${r.period_num}`] = r.subject; });
        setSubjects(map);
    };

    useEffect(() => { fetchClassTimetable(selectedClassId); }, [selectedClassId]);

    const handleGenerate = async (e) => {
        e.preventDefault();
        if (!confirm("Reset global slots?")) return;
        try { await axios.post(`${API_BASE}/admin/timetable/generate`, config); fetchGrid(); alert("Slots generated!"); } catch (err) { alert("Error"); }
    };

    const handleSaveTimetable = async () => {
        if (!selectedClassId) return;
        const payload = {
            class_id: selectedClassId,
            subjects: Object.entries(subjects).map(([k, v]) => {
                const [day, period] = k.split('_');
                return { day, period, subject: v };
            })
        };
        try { await axios.post(`${API_BASE}/admin/timetable/class`, payload); alert("Timetable saved!"); } catch (err) { alert("Error"); }
    };

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    return (
        <div className="space-y-6">
            {/* Global Config */}
            <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border">
                <h3 className="font-bold text-lg mb-4 text-neo-navy dark:text-white flex items-center gap-2"><Settings className="w-4 h-4" /> Global Slot Config</h3>
                <form onSubmit={handleGenerate} className="grid grid-cols-2 lg:grid-cols-6 gap-4 items-end">
                    <div><label className="text-xs font-bold dark:text-neo-subtext">Start</label><input type="time" value={config.start_time} onChange={e => setConfig({ ...config, start_time: e.target.value })} className="w-full p-2 rounded-lg bg-neo-bg dark:bg-white/5 border dark:border-white/10 dark:text-white" /></div>
                    <div><label className="text-xs font-bold dark:text-neo-subtext">End</label><input type="time" value={config.end_time} onChange={e => setConfig({ ...config, end_time: e.target.value })} className="w-full p-2 rounded-lg bg-neo-bg dark:bg-white/5 border dark:border-white/10 dark:text-white" /></div>
                    <div><label className="text-xs font-bold dark:text-neo-subtext">Duration (m)</label><input type="number" value={config.duration} onChange={e => setConfig({ ...config, duration: e.target.value })} className="w-full p-2 rounded-lg bg-neo-bg dark:bg-white/5 border dark:border-white/10 dark:text-white" /></div>
                    <div><label className="text-xs font-bold dark:text-neo-subtext">Lunch Start</label><input type="time" value={config.lunch_start} onChange={e => setConfig({ ...config, lunch_start: e.target.value })} className="w-full p-2 rounded-lg bg-neo-bg dark:bg-white/5 border dark:border-white/10 dark:text-white" /></div>
                    <div><label className="text-xs font-bold dark:text-neo-subtext">Lunch End</label><input type="time" value={config.lunch_end} onChange={e => setConfig({ ...config, lunch_end: e.target.value })} className="w-full p-2 rounded-lg bg-neo-bg dark:bg-white/5 border dark:border-white/10 dark:text-white" /></div>
                    <button type="submit" className="p-2 bg-neo-red text-white font-bold rounded-lg hover:opacity-90">Reset Slots</button>
                </form>
            </div>

            {/* Class Timetable Editor */}
            <div className="bg-neo-surface dark:bg-neo-dark-surface p-6 rounded-2xl border border-neo-border dark:border-neo-dark-border">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-lg text-neo-navy dark:text-white">Class Timetable</h3>
                    <select value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)} className="p-2 rounded-lg bg-neo-bg dark:bg-white/5 border dark:border-white/10 dark:text-white">
                        <option value="">-- Select Class --</option>
                        {classes.map(c => <option key={c.id} value={c.id}>{c.year}-{c.dept}-{c.section}</option>)}
                    </select>
                </div>

                {selectedClassId ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr>
                                    <th className="p-2 text-left dark:text-neo-subtext">Day</th>
                                    {grid.map(p => (
                                        <th key={p.period_num} className="p-2 text-center min-w-[100px] border-l dark:border-white/10">
                                            <div className="dark:text-white">{p.label}</div>
                                            <div className="text-[10px] text-neo-subtext">{p.time_range}</div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y dark:divide-white/10">
                                {days.map(day => (
                                    <tr key={day}>
                                        <td className="p-2 font-bold dark:text-white">{day}</td>
                                        {grid.map(p => (
                                            <td key={p.period_num} className={`p-1 border-l dark:border-white/10 ${p.type === 'Lunch' ? 'bg-black/5 dark:bg-white/5' : ''}`}>
                                                {p.type === 'Lunch' ? (
                                                    <div className="text-center text-xs text-neo-subtext italic">Lunch</div>
                                                ) : (
                                                    <input
                                                        value={subjects[`${day}_${p.period_num}`] || ''}
                                                        onChange={e => setSubjects({ ...subjects, [`${day}_${p.period_num}`]: e.target.value })}
                                                        className="w-full p-1 text-center bg-transparent outline-none dark:text-white focus:bg-neo-blue/10 rounded"
                                                        placeholder="-"
                                                    />
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <button onClick={handleSaveTimetable} className="mt-4 w-full py-3 bg-neo-green text-white font-bold rounded-xl bg-[#28a745] hover:opacity-90 flex items-center justify-center gap-2">
                            <Save className="w-4 h-4" /> Save Timetable
                        </button>
                    </div>
                ) : (
                    <div className="text-center py-10 text-neo-subtext">Select a class to edit timetable</div>
                )}
            </div>
        </div>
    );
};

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');



    useEffect(() => {
        const fetchStats = async () => {
            try { const response = await axios.get(`${API_BASE}/stats/admin`); setStats(response.data); } catch (error) { console.error(error); } finally { setLoading(false); }
        };
        fetchStats();
    }, []);

    const handleSendAlerts = async () => {
        if (!confirm("Send daily absentee alerts to parents? This may take time.")) return;
        try {
            const res = await axios.post(`${API_BASE}/admin/alerts/daily`);
            alert(res.data.message);
        } catch (err) {
            alert("Error sending alerts: " + (err.response?.data?.error || err.message));
        }
    };

    const TabButton = ({ id, label, icon: Icon }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === id ? 'bg-neo-blue text-white shadow-lg shadow-neo-blue/20' : 'text-neo-subtext hover:text-neo-navy dark:hover:text-white hover:bg-neo-bg dark:hover:bg-white/5'}`}
        >
            <Icon className="w-4 h-4" /> {label}
        </button>
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neo-border dark:border-neo-dark-border pb-6">
                <div>
                    <h2 className="text-3xl font-bold text-neo-navy dark:text-white">Admin Console</h2>
                    <p className="text-neo-subtext mt-1">System overview and global controls.</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    {/* Actions */}
                    <button onClick={handleSendAlerts} className="flex items-center gap-2 px-4 py-2 bg-neo-red/10 text-neo-red hover:bg-neo-red hover:text-white rounded-lg font-semibold transition border border-neo-red/20">
                        <span className="text-lg">📢</span> Send Alerts
                    </button>

                    {/* Tabs */}
                    <div className="flex items-center gap-2 bg-neo-surface dark:bg-neo-dark-surface p-1 rounded-xl border border-neo-border dark:border-neo-dark-border">
                        <TabButton id="overview" label="Overview" icon={Activity} />
                        <TabButton id="faculty" label="Faculty" icon={Users} />
                        <TabButton id="classes" label="Classes" icon={BookOpen} />
                        <TabButton id="calendar" label="Calendar" icon={CalendarIcon} />
                        <TabButton id="timetable" label="Timetable" icon={Table} />
                    </div>
                </div>
            </div>

            {/* Tab Content */}
            <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
            >
                {activeTab === 'overview' && <OverviewTab stats={stats} loading={loading} />}
                {activeTab === 'faculty' && <FacultyTab />}
                {activeTab === 'classes' && <ClassesTab />}
                {activeTab === 'calendar' && <CalendarTab />}
                {activeTab === 'timetable' && <TimetableTab />}
            </motion.div>
        </div>
    );
};

export default AdminDashboard;
