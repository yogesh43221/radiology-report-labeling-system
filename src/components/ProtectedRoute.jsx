// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children }) => {
    const { authToken, isLoading, currentUser } = useAuth(); // Get authToken and isLoading
    const location = useLocation();

    if (isLoading) {
        // You can show a global loading spinner or a minimal loading message
        return (
            <div className="flex items-center justify-center h-screen">
                <div>Loading authentication status...</div>
            </div>
        );
    }

    if (!authToken || !currentUser) { // Check for both token and user object after loading
        console.log("ProtectedRoute: Not authenticated, redirecting to login. Current location:", location.pathname);
        // Redirect them to the /login page, saving the current location
        // so we can send them along after they login.
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return children; // User is authenticated, render the protected component
};

export default ProtectedRoute;
