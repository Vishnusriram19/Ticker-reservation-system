import { Navigate, Outlet } from "react-router-dom";

function AdminProtectedRoute() {
    const admin = localStorage.getItem("admin");

    return admin ? <Outlet /> : <Navigate to="/admin-login" replace />;
}

export default AdminProtectedRoute;
