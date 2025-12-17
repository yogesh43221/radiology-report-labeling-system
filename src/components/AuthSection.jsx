// src/components/AuthSection.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom'; // Import Link
import { useAuth } from '../contexts/AuthContext';

const AuthSection = ({ isLoginView, setIsLoginView, onAuthSuccess }) => {
    // State variables for form inputs - DECLARED ONLY ONCE HERE
    const [loginUsername, setLoginUsername] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [signupUsername, setSignupUsername] = useState('');
    const [signupEmail, setSignupEmail] = useState('');
    const [signupPassword, setSignupPassword] = useState('');
    const [signupFullName, setSignupFullName] = useState('');

    const [localIsLoading, setLocalIsLoading] = useState(false);
    const { login, signup, authError, clearAuthError } = useAuth(); 

    useEffect(() => {
        // console.log('AuthSection useEffect: Clearing authError. Current isLoginView:', isLoginView);
        clearAuthError();
    }, [isLoginView, clearAuthError]);

    const handleLoginSubmit = async (event) => {
        event.preventDefault();
        setLocalIsLoading(true);
        try {
            await login(loginUsername, loginPassword);
            if (onAuthSuccess) onAuthSuccess(); 
        } catch (err) {
            // console.log('AuthSection: login submit caught local error (should be rare):', err);
            // Error display is handled by authError from context
        } finally {
            setLocalIsLoading(false);
        }
    };

    const handleSignupSubmit = async (event) => {
        event.preventDefault();
        setLocalIsLoading(true);
        try {
            await signup(signupUsername, signupEmail, signupPassword, signupFullName);
            alert('Signup successful! Please login.'); 
            setIsLoginView(true); 
            setSignupUsername(''); setSignupEmail(''); setSignupPassword(''); setSignupFullName('');
            if (onAuthSuccess) onAuthSuccess();
        } catch (err) {
            // console.log('AuthSection: signup submit caught local error (should be rare):', err);
            // Error display is handled by authError from context
        } finally {
            setLocalIsLoading(false);
        }
    };
    
    const commonInputClass = "shadow appearance-none border rounded w-full py-2 px-3 text-slate-700 leading-tight focus:outline-none focus:shadow-outline";
    const commonLabelClass = "block text-slate-700 text-sm font-bold mb-2";
    const commonButtonClass = "bg-sky-600 hover:bg-sky-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline w-full";

    // console.log('AuthSection rendering, authError from context:', authError);

    return (
        <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md">
            <h1 className="text-2xl font-semibold text-slate-900 mb-6 text-center">
                {isLoginView ? 'Login to Validation App' : 'Create Your Account'}
            </h1>
            
            {authError && (
                <div 
                    className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" 
                    role="alert"
                    // You can remove or adjust the aggressive styles once error display is confirmed working
                    style={{ 
                        border: '5px solid limegreen', color: 'black', backgroundColor: 'yellow', 
                        fontSize: '20px', padding: '15px', zIndex: 9999, textAlign: 'left' 
                    }} 
                >
                    <strong className="font-bold" style={{color: 'black'}}>Error: </strong>
                    <span className="block sm:inline" style={{color: 'black'}}>{authError}</span>
                </div>
            )}

            {isLoginView ? (
                <form onSubmit={handleLoginSubmit}>
                    <div className="mb-4">
                        <label className={commonLabelClass} htmlFor="login-username">Username</label>
                        <input className={commonInputClass} id="login-username" type="text" placeholder="Username" value={loginUsername} onChange={(e) => setLoginUsername(e.target.value)} disabled={localIsLoading} required />
                    </div>
                    <div className="mb-6">
                        <label className={commonLabelClass} htmlFor="login-password">Password</label>
                        <input className={`${commonInputClass} mb-3`} id="login-password" type="password" placeholder="Password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} disabled={localIsLoading} required />
                    </div>
                    <div className="flex items-center justify-between mb-4">
                        <button className={`${commonButtonClass} ${localIsLoading ? 'opacity-50 cursor-not-allowed' : ''}`} type="submit" disabled={localIsLoading}>
                            {localIsLoading ? 'Signing In...' : 'Sign In'}
                        </button>
                    </div>
                </form>
            ) : (
                <form onSubmit={handleSignupSubmit}>
                    <div className="mb-4">
                        <label className={commonLabelClass} htmlFor="signup-username">Username</label>
                        <input className={commonInputClass} id="signup-username" type="text" placeholder="Choose a username" value={signupUsername} onChange={(e) => setSignupUsername(e.target.value)} disabled={localIsLoading} required />
                    </div>
                    <div className="mb-4">
                        <label className={commonLabelClass} htmlFor="signup-email">Email</label>
                        <input className={commonInputClass} id="signup-email" type="email" placeholder="Your email address" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} disabled={localIsLoading} required />
                    </div>
                    <div className="mb-4">
                        <label className={commonLabelClass} htmlFor="signup-password">Password</label>
                        <input className={commonInputClass} id="signup-password" type="password" placeholder="Create a strong password" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} disabled={localIsLoading} required />
                    </div>
                    <div className="mb-6">
                        <label className={commonLabelClass} htmlFor="signup-fullname">Full Name <span className="text-xs font-normal">(Optional)</span></label>
                        <input className={commonInputClass} id="signup-fullname" type="text" placeholder="Your full name" value={signupFullName} onChange={(e) => setSignupFullName(e.target.value)} disabled={localIsLoading} />
                    </div>
                    <div className="flex items-center justify-between mb-4">
                        <button className={`${commonButtonClass} ${localIsLoading ? 'opacity-50 cursor-not-allowed' : ''}`} type="submit" disabled={localIsLoading}>
                            {localIsLoading ? 'Creating Account...' : 'Sign Up'}
                        </button>
                    </div>
                </form>
            )}

            <div className="text-center mt-4">
                <button
                    onClick={() => {
                        setIsLoginView(!isLoginView);
                        // clearAuthError(); // useEffect now handles this based on isLoginView change
                    }}
                    className="inline-block align-baseline font-bold text-sm text-sky-600 hover:text-sky-800"
                >
                    {isLoginView ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
                </button>
            </div>
            
            {isLoginView && (
                <div className="text-center mt-2">
                    <Link
                        to="/forgot-password"
                        className="inline-block align-baseline font-normal text-xs text-slate-500 hover:text-slate-700"
                    >
                        Forgot Password?
                    </Link>
                </div>
            )}
        </div>
    );
};

export default AuthSection;