// src/pages/LoginPage.jsx
import React, { useState, useEffect } from 'react'; // Added useEffect
import { useLocation, Navigate } from 'react-router-dom';
import AuthSection from '../components/AuthSection';
import { useAuth } from '../contexts/AuthContext';

const LoginPage = () => {
    const location = useLocation();
    const { authToken, currentUser, isLoading: authContextLoading, clearAuthError } = useAuth(); 

    const [isLoginView, setIsLoginView] = useState(true);
    const from = location.state?.from?.pathname || "/dashboard";

    // Clear any existing auth errors when LoginPage mounts or isLoginView changes from here too (optional, as AuthSection handles it)
    useEffect(() => {
        // clearAuthError(); // This might be too aggressive, AuthSection's useEffect is more targeted.
                          // Keep it if you want errors cleared every time LoginPage focuses/changes mode at this level.
    }, [isLoginView, clearAuthError]);


    const handleAuthAttemptDone = () => {
        // console.log(`LoginPage: ${isLoginView ? 'Login' : 'Signup'} attempt processed by AuthSection.`);
        // Navigation is now primarily driven by AuthContext state (currentUser) in App.jsx or ProtectedRoute
    };
    
    if (authContextLoading) {
        return <div className="flex items-center justify-center h-screen">Verifying session...</div>;
    }

    if (authToken && currentUser) {
        return <Navigate to={from} replace />;
    }

    return (
        // The outer div for centering is still here
        <div className="flex-1 p-6 flex flex-col items-center justify-center min-h-screen bg-slate-100">
            <AuthSection 
                isLoginView={isLoginView} 
                setIsLoginView={setIsLoginView} 
                onAuthSuccess={handleAuthAttemptDone} 
            />
        </div>
    );
};

export default LoginPage;