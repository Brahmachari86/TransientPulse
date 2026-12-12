import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Home from "./pages/Home";
import RoutesPage from "./pages/Routes";
import Reports from "./pages/Reports";
import Predictions from "./pages/Predictions";
import Recommendations from "./pages/Recommendations";
import AdminDashboard from "./pages/AdminDashboard";

import MainLayout from "./components/MainLayout";

// Protected Route
function ProtectedRoute({ children }) {

    const { isAuthenticated } = useAuth();

    return isAuthenticated
        ? children
        : <Navigate to="/login" replace />;
}


// Admin Protected Route
function AdminRoute({ children }) {

    const { user, isAuthenticated } = useAuth();

    const role = String(
        user?.role?.name ||
        user?.role?.authority ||
        user?.role ||
        ""
    ).toUpperCase();

    const isAdmin = role.includes("ADMIN");

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (!isAdmin) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}


function App() {

    return (

        <BrowserRouter>

            <Routes>

                {/* Public Pages */}

                <Route
                    path="/"
                    element={<Navigate to="/login" replace />}
                />

                <Route
                    path="/login"
                    element={<Login />}
                />

                <Route
                    path="/register"
                    element={<Register />}
                />


                {/* Protected User Pages */}

                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/home"
                    element={
                        <ProtectedRoute>
                            <Home />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/routes"
                    element={
                        <ProtectedRoute>
                            <RoutesPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/reports"
                    element={
                        <ProtectedRoute>
                            <Reports />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/predictions"
                    element={
                        <ProtectedRoute>
                            <Predictions />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/recommendations"
                    element={
                        <ProtectedRoute>
                            <Recommendations />
                        </ProtectedRoute>
                    }
                />


                {/* Admin Dashboard - Admin Only */}

                <Route
                    path="/admin"
                    element={
                        <AdminRoute>
                            <MainLayout>
                                <AdminDashboard />
                            </MainLayout>
                        </AdminRoute>
                    }
                />

            </Routes>

        </BrowserRouter>

    );
}

export default App;