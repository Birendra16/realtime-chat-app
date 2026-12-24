import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../features/auth/auth-context';

export function GuestRoute() {
    return useAuth().user ? <Navigate to="/" replace /> : <Outlet />;
}

export function ProtectedRoute() {
    return useAuth().user ? <Outlet /> : <Navigate to="/login" replace />;
}

export function AdminRoute() {
    return useAuth().user?.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />;
}
