import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import { authAPI } from './api';

function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            authAPI.me()
                .then(res => {
                    setUser(res.data);
                    localStorage.setItem('user', JSON.stringify(res.data));
                })
                .catch(() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const handleLogin = (userData, token) => {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <Router>
            <Toaster position="top-right" />
            <Routes>
                <Route
                    path="/login"
                    element={user ? <Navigate to="/" /> : <LoginPage onLogin={handleLogin} />}
                />
                <Route
                    path="/register"
                    element={user ? <Navigate to="/" /> : <RegisterPage onLogin={handleLogin} />}
                />
                <Route
                    path="/"
                    element={user ? <ProjectsPage user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
                />
                <Route
                    path="/project/:id"
                    element={user ? <ProjectDetailPage user={user} onLogout={handleLogout} /> : <Navigate to="/login" />}
                />
            </Routes>
        </Router>
    );
}

export default App;
