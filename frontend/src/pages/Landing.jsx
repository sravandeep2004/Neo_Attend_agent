import { motion } from 'framer-motion';
import { Shield, BookOpen, GraduationCap, ArrowRight, Zap, BrainCircuit, Sun, Moon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

const RoleCard = ({ title, icon: Icon, description, href, color, delay }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.5 }}
        whileHover={{ y: -5 }}
        className="relative group"
    >
        <Link to={href} className="block h-full">
            <div className="h-full bg-white dark:bg-neo-dark-surface border border-neo-border dark:border-neo-dark-border p-5 lg:p-8 rounded-2xl hover:border-neo-blue/50 dark:hover:border-neo-blue/50 hover:shadow-xl hover:shadow-neo-blue/10 transition-all duration-300 relative overflow-hidden">
                {/* Glow Effect */}
                <div className={`absolute top-0 right-0 w-32 h-32 bg-${color}-500/5 rounded-full blur-3xl group-hover:bg-${color}-500/10 transition-colors`} />

                <div className={`w-12 h-12 lg:w-14 lg:h-14 rounded-xl bg-${color}-500/10 flex items-center justify-center mb-4 lg:mb-6 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className={`w-6 h-6 lg:w-7 lg:h-7 text-${color}-600 dark:text-${color}-400`} />
                </div>

                <h3 className="text-xl lg:text-2xl font-bold text-neo-navy dark:text-white mb-2">{title}</h3>
                <p className="text-sm lg:text-base text-neo-subtext mb-4 lg:mb-6">{description}</p>

                <div className="flex items-center text-sm font-medium text-neo-blue group-hover:translate-x-1 transition-transform">
                    <span>Login as {title}</span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                </div>
            </div>
        </Link>
    </motion.div>
);

const Landing = () => {
    const { isDark, toggleTheme } = useTheme();

    return (
        <div className="min-h-screen flex flex-col bg-neo-bg dark:bg-neo-dark-bg transition-colors duration-300 relative overflow-x-hidden">
            {/* Background Decor */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-neo-blue/5 blur-[120px] rounded-full pointer-events-none" />

            {/* Navbar Placeholder (Just Logo) */}
            <nav className="relative z-10 px-8 py-4 flex justify-between items-center max-w-7xl mx-auto w-full">
                <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-neo-blue rounded-lg flex items-center justify-center">
                        <Zap className="text-white w-5 h-5 fill-current" />
                    </div>
                    <span className="font-bold text-neo-navy dark:text-white text-xl tracking-tight">NeoAttend</span>
                </div>
                <button
                    onClick={toggleTheme}
                    className="p-2.5 rounded-xl bg-white/50 dark:bg-white/5 border border-neo-border dark:border-white/10 text-neo-subtext hover:text-neo-blue transition-all duration-300 hover:scale-105"
                    aria-label="Toggle Dark Mode"
                >
                    {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
            </nav>

            {/* Hero Content */}
            <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full max-w-7xl mx-auto px-6 pt-4 pb-16 lg:pb-24">
                <div className="text-center max-w-3xl mx-auto mb-6 lg:mb-10">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="inline-flex items-center space-x-2 bg-neo-blue/10 text-neo-blue px-4 py-1.5 rounded-full text-sm font-medium mb-6 ring-1 ring-neo-blue/20"
                    >
                        <BrainCircuit className="w-6 h-6" />
                        <span>Cognitive AI Agent</span>
                    </motion.div>

                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-4xl md:text-5xl lg:text-7xl font-bold text-neo-navy dark:text-white mb-4 lg:mb-6 tracking-tight leading-tight"
                    >
                        Attendance, <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-neo-blue to-neo-cyan">Reimagined</span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-lg md:text-xl text-neo-subtext leading-relaxed px-4"
                    >
                        Seamless attendance tracking for the modern university. <br className="hidden md:block" />
                        Automated, secure, and instant for everyone.
                    </motion.p>
                </div>

                {/* Role Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 xl:gap-6 max-w-5xl mx-auto w-full">
                    <RoleCard
                        title="Student"
                        icon={GraduationCap}
                        description="Access your attendance dashboard and track your academic progress."
                        href="/login?role=student"
                        color="green"
                        delay={0.2}
                    />
                    <RoleCard
                        title="Faculty"
                        icon={BookOpen}
                        description="Manage classes, mark attendance, and view student analytics."
                        href="/login?role=faculty"
                        color="blue"
                        delay={0.3}
                    />
                    <RoleCard
                        title="Admin"
                        icon={Shield}
                        description="System configuration, user management, and global reporting."
                        href="/login?role=admin"
                        color="red"
                        delay={0.4}
                    />
                </div>

            </main>

            {/* Footer */}
            <footer className="relative z-10 w-full text-center border-t border-neo-border dark:border-white/5 py-4 mt-auto">
                <p className="text-neo-subtext text-xs md:text-sm">© 2026 NeoAttend Agent. All rights reserved.</p>
            </footer>
        </div>
    );
};

export default Landing;
