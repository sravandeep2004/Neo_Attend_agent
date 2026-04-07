import { useState, useEffect } from 'react';

import { motion } from 'framer-motion';
import { User, Lock, ArrowRight, Shield, BookOpen, GraduationCap, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const Login = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const role = searchParams.get('role') || 'student';

    // Form State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Role Configuration
    const roleConfig = {
        admin: {
            title: 'Administrator',
            icon: Shield,
            color: 'text-neo-red',
            bg: 'bg-neo-red',
            border: 'focus:border-neo-red',
            ring: 'focus:ring-neo-red',
            gradient: 'from-neo-red to-orange-500',
            label: 'Username / Email'
        },
        faculty: {
            title: 'Faculty Member',
            icon: BookOpen,
            color: 'text-neo-blue',
            bg: 'bg-neo-blue',
            border: 'focus:border-neo-blue',
            ring: 'focus:ring-neo-blue',
            gradient: 'from-neo-blue to-neo-cyan',
            label: 'Faculty Email'
        },
        student: {
            title: 'Student Portal',
            icon: GraduationCap,
            color: 'text-green-600 dark:text-green-400',
            bg: 'bg-green-600',
            border: 'focus:border-green-500',
            ring: 'focus:ring-green-500',
            gradient: 'from-green-600 to-emerald-400',
            label: 'Roll Number or Email'
        }
    };

    const config = roleConfig[role] || roleConfig.student;
    const Icon = config.icon;

    const handleLogin = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const res = await axios.post(`${API_BASE}/login`, {
                role,
                email, // serves as ID/username too
                password
            });

            if (res.data.success) {
                // Save User Info
                const user = res.data.user;
                localStorage.setItem('user', JSON.stringify(user));
                localStorage.setItem('role', role);
                console.log(`Welcome back, ${user.name || 'User'}!`);

                // Dispatch event for other components to listen (e.g. Navbar)
                window.dispatchEvent(new Event('storage'));

                // Navigate
                if (role === 'admin') navigate('/admin');
                else if (role === 'faculty') navigate('/select-class?mode=dashboard');
                else navigate('/student');
            }
        } catch (err) {
            alert(err.response?.data?.message || 'Login failed. Please check your credentials.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-neo-bg dark:bg-neo-dark-bg flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300">
            {/* Background Blob */}
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] ${config.bg}/5 blur-[120px] rounded-full pointer-events-none`} />

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md bg-white dark:bg-neo-dark-surface border border-neo-border dark:border-neo-dark-border rounded-2xl shadow-2xl relative z-10 overflow-hidden"
            >
                {/* Header with Role Color */}
                <div className={`h-2 w-full bg-gradient-to-r ${config.gradient}`} />

                <div className="p-8">
                    <Link to="/" className="inline-flex items-center text-sm text-neo-subtext hover:text-neo-navy dark:hover:text-white mb-6 transition-colors group">
                        <ArrowLeft className="w-4 h-4 mr-1 group-hover:-translate-x-1 transition-transform" />
                        Back to Home
                    </Link>

                    <div className="flex items-center space-x-3 mb-8">
                        <div className={`w-12 h-12 rounded-xl ${config.bg}/10 flex items-center justify-center`}>
                            <Icon className={`w-6 h-6 ${config.color}`} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-neo-navy dark:text-white">{config.title}</h1>
                            <p className="text-sm text-neo-subtext">Sign in to continue</p>
                        </div>
                    </div>


                    <form onSubmit={handleLogin} className="space-y-5">
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-neo-navy dark:text-neo-dark-text">{config.label}</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neo-subtext" />
                                <input
                                    type={role === 'student' || role === 'admin' ? "text" : "email"}
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder={role === 'student' ? 'e.g. 21CSE101' : 'Email Address'}
                                    className={`w-full pl-10 pr-4 py-2.5 bg-neo-bg dark:bg-black/20 border border-neo-border dark:border-neo-dark-border rounded-xl outline-none focus:ring-2 focus:ring-opacity-20 transition-all text-neo-text dark:text-white ${config.border} ${config.ring}`}
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-sm font-medium text-neo-navy dark:text-neo-dark-text">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-neo-subtext" />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className={`w-full pl-10 pr-4 py-2.5 bg-neo-bg dark:bg-black/20 border border-neo-border dark:border-neo-dark-border rounded-xl outline-none focus:ring-2 focus:ring-opacity-20 transition-all text-neo-text dark:text-white ${config.border} ${config.ring}`}
                                    required
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between">
                            <label className="flex items-center space-x-2 cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    checked={showPassword}
                                    onChange={() => setShowPassword(!showPassword)}
                                    className="rounded border-neo-border text-neo-blue focus:ring-neo-blue" 
                                />
                                <span className="text-sm text-neo-subtext">Show Password</span>
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className={`w-full py-3 px-4 rounded-xl text-white font-medium bg-gradient-to-r ${config.gradient} hover:opacity-90 transition-opacity shadow-lg shadow-${config.bg}/20 flex items-center justify-center`}
                        >
                            {isLoading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <>
                                    <span>Sign In</span>
                                    <ArrowRight className="w-5 h-5 ml-2" />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-6 text-center">
                        <p className="text-xs text-neo-subtext">
                            Please use your official college credentials to log in.
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default Login;
