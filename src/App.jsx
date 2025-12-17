// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, Outlet, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import ValidationPage from './pages/ValidationPage';
import LabelingPage from './pages/LabelingPage';
import ProtectedRoute from './components/ProtectedRoute';
import ForgotPasswordPage from './pages/ForgotPasswordPage'; 
import ResetPasswordPage from './pages/ResetPasswordPage';   

// Placeholder components for new routes
const ValidatedByMePage = () => (
    // ... (content for ValidatedByMePage remains the same)
    <div className="p-6 bg-white shadow-md rounded-lg">
        <h2 className="text-2xl font-semibold text-slate-800">Validated By Me</h2>
        <p className="mt-4 text-slate-600">This page will display tasks/reports validated by you.</p>
    </div>
);
const LabelingByMePage = () => (
    // ... (content for LabelingByMePage remains the same)
    <div className="p-6 bg-white shadow-md rounded-lg">
        <h2 className="text-2xl font-semibold text-slate-800">Labeling By Me</h2>
        <p className="mt-4 text-slate-600">This page will display tasks/reports labeled by you.</p>
    </div>
);


// Dashboard Page Component
const DashboardPage = () => (
    <div className="p-8 bg-white shadow-lg rounded-xl">
        <h2 className="text-3xl font-bold mb-6 text-slate-800">Dashboard</h2>
        <p className="mb-8 text-lg text-slate-600">Welcome! Select a task category to begin.</p>
        <nav className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link
                to="/validation"
                className="block p-6 bg-sky-500 hover:bg-sky-600 text-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200 ease-in-out transform hover:-translate-y-1"
            >
                <h3 className="text-xl font-semibold mb-2">Validation Tasks</h3>
                <p className="text-sm opacity-90">Review and validate coded reports.</p>
            </Link>
            <Link
                to="/labeling"
                className="block p-6 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200 ease-in-out transform hover:-translate-y-1"
            >
                <h3 className="text-xl font-semibold mb-2">Labeling Task</h3>
                <p className="text-sm opacity-90">Perform coding and labeling of reports.</p>
            </Link>
             <Link
                to="/validated-by-me"
                className="block p-6 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200 ease-in-out transform hover:-translate-y-1"
            >
                <h3 className="text-xl font-semibold mb-2">Validated By Me</h3>
                <p className="text-sm opacity-90">View tasks you have validated.</p>
            </Link>
             <Link
                to="/labeling-by-me"
                className="block p-6 bg-amber-500 hover:bg-amber-600 text-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200 ease-in-out transform hover:-translate-y-1"
            >
                <h3 className="text-xl font-semibold mb-2">Labeling By Me</h3>
                <p className="text-sm opacity-90">View tasks you have labeled.</p>
            </Link>
        </nav>
    </div>
);

// AppLayout: Sidebar and main content area for authenticated users
const AppLayout = () => {
    const { currentUser, logout } = useAuth();
    const location = useLocation();
    const sidebarWidth = "w-60"; 

    const navLinkClasses = "block py-2.5 px-4 rounded-md transition-colors duration-150 ease-in-out text-slate-600 hover:bg-slate-200 hover:text-slate-800";
    const activeNavLinkClasses = "bg-sky-100 text-sky-700 font-semibold border-l-4 border-sky-500";


    return (
        <div className="flex h-screen bg-slate-100"> 
            <aside className={`bg-white text-slate-700 ${sidebarWidth} p-4 flex flex-col fixed top-0 left-0 h-full shadow-lg border-r border-slate-200`}>
                <div className="mb-8 text-center">
                     <Link to="/dashboard" className="text-3xl font-bold text-sky-600 hover:text-sky-700 transition-colors">
                        sum+r 
                    </Link>
                </div>

                <nav className="flex-grow space-y-1.5">
                    <Link to="/validation" className={`${navLinkClasses} ${location.pathname.startsWith('/validation') ? activeNavLinkClasses : ''}`}>
                        Validation
                    </Link>
                    <Link to="/labeling" className={`${navLinkClasses} ${location.pathname.startsWith('/labeling') ? activeNavLinkClasses : ''}`}>
                        Labeling Task 
                    </Link>
                    <Link to="/validated-by-me" className={`${navLinkClasses} ${location.pathname.startsWith('/validated-by-me') ? activeNavLinkClasses : ''}`}>
                        Validated by me 
                    </Link>
                    <Link to="/labeling-by-me" className={`${navLinkClasses} ${location.pathname.startsWith('/labeling-by-me') ? activeNavLinkClasses : ''}`}>
                        Labeling by me 
                    </Link>
                </nav>

                <div className="mt-auto pt-4 border-t border-slate-200">
                    {currentUser && (
                        <div className="text-xs mb-3 text-center text-slate-500">
                            <p>Logged in as:</p>
                            <strong className="block truncate font-medium text-slate-700" title={currentUser.full_name || currentUser.username}>
                                {currentUser.full_name || currentUser.username}
                            </strong>
                        </div>
                    )}
                    <button
                        onClick={logout}
                        className="w-full bg-slate-200 hover:bg-red-500 hover:text-white text-slate-700 font-semibold py-2 px-3 rounded-md text-sm transition-colors duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-opacity-50"
                    >
                        Logout
                    </button>
                </div>
            </aside>
            <div className={`flex-grow ${sidebarWidth ? 'ml-60' : ''} overflow-y-auto p-6`}> 
                <Outlet />
            </div>
        </div>
    );
};

// Component to manage overall application routing logic
function AppRoutes() {
  const { authToken, isLoading, currentUser } = useAuth();

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen text-slate-600">Initializing Application...</div>;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          !isLoading && authToken && currentUser ? <Navigate to="/dashboard" replace /> : <LoginPage />
        }
      />
      
      {/* NEW: Route for Forgot Password */}
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      
      {/* NEW: Route for Reset Password (token handling will be added later) */}
      {/* For now, let's use a simple path. Later it could be /reset-password/:token */}
      <Route path="/reset-password" element={<ResetPasswordPage />} /> 
      {/* Example with token: <Route path="/reset-password/:token" element={<ResetPasswordPage />} /> */}


      <Route
        path="/"
        element={
            <ProtectedRoute>
                <AppLayout />
            </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="validation" element={<ValidationPage />} />
        <Route path="labeling" element={<LabelingPage />} />
        <Route path="validated-by-me" element={<ValidatedByMePage />} /> 
        <Route path="labeling-by-me" element={<LabelingByMePage />} />   
      </Route>

      <Route path="*" element={<Navigate to={authToken && currentUser ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}

function App() {
    return (
        <AuthProvider>
            <Router>
                <AppRoutes />
            </Router>
        </AuthProvider>
    );
}

export default App;