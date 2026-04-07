import Navbar from '../components/Navbar';

const Layout = ({ children }) => {
    return (
        <div className="bg-neo-bg dark:bg-neo-dark-bg min-h-screen text-neo-text dark:text-neo-dark-text font-sans relative selection:bg-neo-blue/20 selection:text-neo-blue transition-colors duration-300">
            {/* Navbar (Fixed) */}
            <Navbar />

            {/* Main Content */}
            <main className="max-w-7xl mx-auto pt-24 px-6 pb-12 w-full">
                {children}
            </main>
        </div>
    );
};

export default Layout;
