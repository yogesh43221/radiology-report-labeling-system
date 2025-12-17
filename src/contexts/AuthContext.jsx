// src/contexts/AuthContext.jsx
import React, { createContext, useState, useContext, useEffect } from 'react';

const API_BASE_URL = 'http://127.0.0.1:8000'; 

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [authToken, setAuthToken] = useState(() => localStorage.getItem('accessToken'));
    const [currentUser, setCurrentUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true); 
    const [authError, setAuthError] = useState(null); // <<< NEW: For authentication errors

    const clearAuthError = () => { // <<< NEW: Function to clear error
        setAuthError(null);
    };

    const fetchCurrentUser = async (token) => {
        if (!token) {
            setCurrentUser(null); setAuthToken(null); localStorage.removeItem('accessToken');
            return null;
        }
        try {
            const response = await fetch(`${API_BASE_URL}/users/me/`, { headers: { 'Authorization': `Bearer ${token}` } });
            const data = await response.json(); 
            if (!response.ok) {
                if (response.status === 401) { localStorage.removeItem('accessToken'); setAuthToken(null); }
                setCurrentUser(null); 
                return null; 
            }
            setCurrentUser(data); 
            return data; 
        } catch (error) {
            setCurrentUser(null); 
            return null; 
        }
    };

    const login = async (username, password) => {
        setIsLoading(true);
        setAuthError(null); // Clear previous errors
        try {
            const formData = new URLSearchParams();
            formData.append('username', username);
            formData.append('password', password);
            const response = await fetch(`${API_BASE_URL}/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString(),
            });
            const tokenData = await response.json();
            if (!response.ok) {
                setAuthError(tokenData.detail || `Login failed: ${response.status}`); // <<< SET AUTH ERROR
                throw new Error(tokenData.detail || `Login failed: ${response.status}`); // Still throw for local handling if needed by caller
            }
            localStorage.setItem('accessToken', tokenData.access_token);
            setAuthToken(tokenData.access_token); 
            const fetchedUser = await fetchCurrentUser(tokenData.access_token); 
            if (!fetchedUser) {
                localStorage.removeItem('accessToken'); setAuthToken(null); setCurrentUser(null);
                const msg = "Login succeeded, but failed to retrieve user details.";
                setAuthError(msg); // <<< SET AUTH ERROR
                console.log('AuthContext: setAuthError called with:', message);
                throw new Error(msg);
            }
            // On successful login, error remains null (or cleared)
        } catch (error) {
            localStorage.removeItem('accessToken'); setAuthToken(null); setCurrentUser(null);
            // If authError wasn't already set by a specific condition above, set a generic one.
            // However, specific errors are usually set before throwing.
            if (!authError && error.message) { // Check if authError was already set from response
                 setAuthError(error.message);
            } else if (!authError) {
                 setAuthError("An unexpected login error occurred.");
            }
            // No need to re-throw if the primary goal is to set context error
            // unless the caller component (AuthSection) has specific logic based on catching it.
            // For simplicity, let's rely on context state for error display.
        } finally {
            setIsLoading(false); 
        }
    };

    const signup = async (username, email, password, fullName = "") => {
        setIsLoading(true);
        setAuthError(null); // Clear previous errors
        try {
            const userData = { username, email, password, full_name: fullName || null };
            const response = await fetch(`${API_BASE_URL}/users/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData),
            });
            const data = await response.json();
            if (!response.ok) {
                let errorMessage = `Signup failed: ${response.status}.`;
                if (data && data.detail) {
                    if (response.status === 400 && data.detail === "Username already registered") {
                        errorMessage = "This username is already taken. Please choose another.";
                    } else if (response.status === 422) { 
                        if (Array.isArray(data.detail)) {
                            errorMessage = data.detail.map(err => `${err.loc && err.loc.length > 1 ? err.loc[1] : "Input"}: ${err.msg}`).join(' ') || "Invalid input.";
                        } else { errorMessage = data.detail; }
                    } else { errorMessage = data.detail; }
                }
                setAuthError(errorMessage); // <<< SET AUTH ERROR
                console.log('AuthContext: setAuthError called with:', message);
                throw new Error(errorMessage); // Still throw for local handling
            }
            return data; // Signup success
        } catch (error) {
             if (!authError && error.message) { // Check if authError was already set from response
                 setAuthError(error.message);
            } else if (!authError) {
                 setAuthError("An unexpected signup error occurred.");
            }
            // No need to re-throw (same as login)
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        localStorage.removeItem('accessToken');
        setAuthToken(null);
        setCurrentUser(null);
        setIsLoading(false); 
        setAuthError(null); // Clear errors on logout
    };

    useEffect(() => {
        const attemptAutoLogin = async () => {
            setIsLoading(true); setAuthError(null);
            const tokenFromStorage = localStorage.getItem('accessToken');
            if (tokenFromStorage) {
                setAuthToken(tokenFromStorage); 
                await fetchCurrentUser(tokenFromStorage); 
            } else {
                setCurrentUser(null);
            }
            setIsLoading(false);
        };
        attemptAutoLogin();
    }, []);

    return (
        <AuthContext.Provider value={{ 
            authToken, currentUser, login, logout, signup, isLoading, 
            authError, clearAuthError, // <<< EXPOSE NEW STATE AND CLEAR FUNCTION
            API_BASE_URL 
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};