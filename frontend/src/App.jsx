import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './layouts/Layout';
import { ThemeProvider } from './context/ThemeContext';
import AdminDashboard from './pages/AdminDashboard';
import StudentDashboard from './pages/StudentDashboard';
import StudentTimetable from './pages/StudentTimetable';
import FacultyDashboard from './pages/FacultyDashboard';
import FacultyStudents from './pages/FacultyStudents';
import FacultyAttendance from './pages/FacultyAttendance';
import FacultyTimetable from './pages/FacultyTimetable';
import Landing from './pages/Landing';
import Login from './pages/Login';
import SelectClass from './pages/SelectClass';
import Classroom from './pages/Classroom';

function App() {
    return (
        <ThemeProvider>
            <BrowserRouter>
                <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Landing />} />
                    <Route path="/login" element={<Login />} />

                    {/* Protected Dashboard Routes */}
                    <Route path="/admin" element={
                        <Layout>
                            <AdminDashboard />
                        </Layout>
                    } />
                    <Route path="/student" element={
                        <Layout>
                            <StudentDashboard />
                        </Layout>
                    } />
                    <Route path="/timetable" element={
                        <Layout>
                            <StudentTimetable />
                        </Layout>
                    } />

                    {/* Faculty Routes */}
                    <Route path="/faculty" element={
                        <Layout>
                            <FacultyDashboard />
                        </Layout>
                    } />
                    <Route path="/faculty/students" element={
                        <Layout>
                            <FacultyStudents />
                        </Layout>
                    } />
                    <Route path="/faculty/attendance" element={
                        <Layout>
                            <FacultyAttendance />
                        </Layout>
                    } />
                    <Route path="/faculty/timetable" element={
                        <Layout>
                            <FacultyTimetable />
                        </Layout>
                    } />

                    {/* Live Class Flow */}
                    <Route path="/select-class" element={<SelectClass />} />
                    <Route path="/classroom" element={<Classroom />} />

                    {/* Redirect any unknown route to Landing */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </ThemeProvider>
    );
}

export default App;
