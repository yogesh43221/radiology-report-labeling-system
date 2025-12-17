// src/pages/ResetPasswordPage.jsx
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom'; // Added useNavigate
import { useAuth } from '../contexts/AuthContext'; // Import useAuth

const ResetPasswordPage = () => {
    const location = useLocation();
    const navigate = useNavigate(); // For redirecting after successful password reset
    const { API_BASE_URL } = useAuth(); // Get API base URL

    const [token, setToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const urlToken = queryParams.get('token');
        if (urlToken) {
            setToken(urlToken);
        } else {
            setError("Invalid or missing password reset token in URL. Please use the link from your email.");
            // Consider redirecting or disabling form if no token
        }
    }, [location.search]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setMessage('');

        if (!token) {
            setError("Password reset token is missing. Please use the link from your email.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        if (newPassword.length < 6) { // Example: Basic password length validation, align with backend if any
            setError("Password must be at least 6 characters long."); // Adjust as needed
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/reset-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    token: token,
                    new_password: newPassword,
                }),
            });

            const data = await response.json(); // Try to parse JSON regardless of response.ok

            if (!response.ok) {
                throw new Error(data.detail || `Request failed with status ${response.status}`);
            }

            setMessage(data.message || "Your password has been reset successfully. You will be redirected to login shortly.");
            setNewPassword('');
            setConfirmPassword('');
            // Redirect to login page after a short delay
            setTimeout(() => {
                navigate('/login');
            }, 3000); // 3-second delay

        } catch (err) {
            setError(err.message || 'An error occurred. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-100">
            <div className="p-8 bg-white shadow-xl rounded-lg w-full max-w-md">
                <h2 className="text-2xl font-semibold text-slate-800 mb-6 text-center">Reset Your Password</h2>
                
                {message && (
                    <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4" role="alert">
                        {message}
                        {/* The redirect will handle moving to login, so explicit link here might be redundant if message indicates redirect */}
                    </div>
                )}
                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
                        {error}
                    </div>
                )}
                
                {/* Show form if no success message, or if there's an error allowing retry (and token exists) */}
                {(!message || error) && token && (
                    <form onSubmit={handleSubmit}>
                        <div className="mb-4">
                            <label className="block text-slate-700 text-sm font-bold mb-2" htmlFor="new-password">
                                New Password
                            </label>
                            <input
                                className="shadow appearance-none border rounded w-full py-2 px-3 text-slate-700 leading-tight focus:outline-none focus:shadow-outline"
                                id="new-password"
                                type="password"
                                placeholder="Enter new password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                disabled={isLoading}
                                required
                            />
                        </div>
                        <div className="mb-6">
                            <label className="block text-slate-700 text-sm font-bold mb-2" htmlFor="confirm-password">
                                Confirm New Password
                            </label>
                            <input
                                className="shadow appearance-none border rounded w-full py-2 px-3 text-slate-700 leading-tight focus:outline-none focus:shadow-outline"
                                id="confirm-password"
                                type="password"
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={isLoading}
                                required
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <button
                                 className="bg-sky-600 hover:bg-sky-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline w-full"
                                 type="submit"
                                 disabled={isLoading || !token} // Also disable if no token
                            >
                                {isLoading ? 'Resetting...' : 'Reset Password'}
                            </button>
                        </div>
                    </form>
                )}
                {/* Show if token is missing and no other message/error is more prominent */}
                {!token && !message && !error && (
                     <div className="text-center text-red-600">
                        Invalid or missing password reset token. Please use the link from your email.
                    </div>
                )}

                {/* Always show back to login link if no success message, or if there's an error */}
                {!message.includes("successfully") && (
                     <div className="text-center mt-6">
                        <Link to="/login" className="inline-block align-baseline font-bold text-sm text-sky-600 hover:text-sky-800">
                            Back to Login
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ResetPasswordPage;