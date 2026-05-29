import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import TasksPage from './pages/TasksPage';
import ProjectsPage from './pages/ProjectsPage';
import UsersPage from './pages/UsersPage';
import AnalyticsPage from './pages/AnalyticsPage';

const Protected = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading"><span className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

const Public = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading"><span className="spinner" /></div>;
  if (user) return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <style>{`
        .page-loading {
          display: flex; align-items: center; justify-content: center;
          min-height: 100vh; background: var(--bg-base);
        }
        .spinner {
          width: 32px; height: 32px; border: 3px solid var(--bg-elevated);
          border-top-color: var(--accent); border-radius: 50%;
          animation: spin 0.7s linear infinite; display: block;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
      <Routes>
        <Route path="/login" element={<Public><LoginPage /></Public>} />
        <Route path="/register" element={<Public><RegisterPage /></Public>} />
        <Route path="/" element={<Protected><Layout /></Protected>}>
          <Route index element={<DashboardPage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="users" element={<Protected roles={['ADMIN']}><UsersPage /></Protected>} />
          <Route path="analytics" element={<Protected roles={['ADMIN','MANAGER']}><AnalyticsPage /></Protected>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
