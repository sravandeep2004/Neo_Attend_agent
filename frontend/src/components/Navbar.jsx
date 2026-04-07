import { LayoutDashboard, Users, BookOpen, Calendar, Settings, Bell, Zap, Menu, X, Moon, Sun, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { isDark, toggleTheme } = useTheme();

    // Get Role
    const [role, setRole] = useState(localStorage.getItem('role'));
    const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'));

    useEffect(() => {
        const syncUser = () => {
            setRole(localStorage.getItem('role'));
            setUser(JSON.parse(localStorage.getItem('user') || '{}'));
        };
        window.addEventListener('storage', syncUser);
        return () => window.removeEventListener('storage', syncUser);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('role');
        localStorage.removeItem('user');
        setRole(null);
        setUser({});
        navigate('/');
    };

    const menuConfigs = {
        admin: [
            { icon: LayoutDashboard, label: 'Dashboard', href: '/admin' },
            { icon: Users, label: 'Users', href: '/admin/users' },
            { icon: Settings, label: 'Settings', href: '/admin/settings' },
        ],
        faculty: [
            { icon: LayoutDashboard, label: 'Dashboard', href: '/faculty' },
            { icon: Users, label: 'Students', href: '/faculty/students' },
            { icon: BookOpen, label: 'Attendance', href: '/faculty/attendance' },
            { icon: Calendar, label: 'Timetable', href: '/faculty/timetable' },
        ],
        student: [
            { icon: LayoutDashboard, label: 'Dashboard', href: '/student' },
            { icon: Calendar, label: 'Schedule', href: '/timetable' },
        ],
        guest: []
    };

    const currentMenu = menuConfigs[role] || menuConfigs.guest;
    const initials = user.name ? user.name.substring(0, 2).toUpperCase() : 'GU';

    if (!role) return null;

    return (
        <div className="fixed top-4 left-0 w-full z-50 flex justify-center px-4 pointer-events-none">
            <motion.nav
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="w-full max-w-6xl bg-white/70 dark:bg-[#0f1014]/70 backdrop-blur-xl border border-white/20 dark:border-white/10 shadow-lg dark:shadow-2xl rounded-2xl pointer-events-auto transition-all"
            >
                <div className="px-5 h-16 flex items-center justify-between">

                    {/* Brand */}
                    <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
                        <div className="w-9 h-9 bg-gradient-to-br from-neo-blue to-cyan-500 rounded-xl flex items-center justify-center shadow-lg shadow-neo-blue/20 group-hover:scale-105 transition-transform">
                            <Zap className="text-white w-5 h-5 fill-current" />
                        </div>
                        <div className="hidden sm:block">
                            <h1 className="font-bold text-neo-navy dark:text-white tracking-tight">NeoAttend</h1>
                        </div>
                    </div>

                    {/* Desktop Menu */}
                    <div className="hidden md:flex items-center bg-gray-100/50 dark:bg-white/5 rounded-full p-1 border border-transparent dark:border-white/5 mx-4">
                        {currentMenu.map((item) => {
                            const isActive = location.pathname === item.href;
                            return (
                                <button
                                    key={item.href}
                                    onClick={() => navigate(item.href)}
                                    className={`relative px-5 py-2 rounded-full text-sm font-medium transition-colors ${isActive ? 'text-neo-blue' : 'text-gray-500 dark:text-gray-400 hover:text-neo-navy dark:hover:text-white'}`}
                                >
                                    {isActive && (
                                        <motion.div
                                            layoutId="nav-pill"
                                            className="absolute inset-0 bg-white dark:bg-white/10 rounded-full shadow-sm"
                                            transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                        />
                                    )}
                                    <span className="relative z-10 flex items-center gap-2">
                                        <item.icon className="w-4 h-4" />
                                        {item.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3">
                        <button onClick={toggleTheme} className="p-2 text-gray-400 hover:text-neo-blue transition-colors">
                            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>

                        <div className="h-6 w-px bg-gray-200 dark:bg-white/10 mx-1" />

                        <div className="relative group">
                            <button className="flex items-center gap-3 pl-1">
                                <span className="hidden sm:block text-sm font-medium text-right">
                                    <span className="block text-neo-navy dark:text-white leading-none">{user.name}</span>
                                    <span className="text-[10px] text-gray-500 uppercase">{role}</span>
                                </span>
                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-white/10 dark:to-white/5 flex items-center justify-center text-sm font-bold text-neo-navy dark:text-white ring-2 ring-white dark:ring-black">
                                    {initials}
                                </div>
                            </button>

                            {/* Dropdown */}
                            <div className="absolute right-0 top-full mt-4 w-48 bg-white dark:bg-[#1a1b1e] rounded-xl shadow-xl border border-gray-100 dark:border-white/10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top-right">
                                <div className="p-1">
                                    <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-colors font-medium">
                                        <LogOut className="w-4 h-4" /> Log Out
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Mobile Toggle */}
                        <button className="md:hidden p-2 text-neo-navy dark:text-white" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
                            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                        </button>
                    </div>
                </div>

                {/* Mobile Menu */}
                <AnimatePresence>
                    {isMobileMenuOpen && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="border-t border-gray-100 dark:border-white/5 overflow-hidden md:hidden"
                        >
                            <div className="p-4 space-y-1">
                                {currentMenu.map((item) => (
                                    <button
                                        key={item.href}
                                        onClick={() => { navigate(item.href); setIsMobileMenuOpen(false); }}
                                        className="w-full flex items-center gap-3 p-3 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
                                    >
                                        <item.icon className="w-5 h-5" />
                                        <span className="font-medium">{item.label}</span>
                                    </button>
                                ))}
                                <button onClick={handleLogout} className="w-full flex items-center gap-3 p-3 rounded-xl text-red-500 hover:bg-red-50">
                                    <LogOut className="w-5 h-5" />
                                    <span className="font-medium">Log Out</span>
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.nav>
        </div>
    );
};

export default Navbar;
