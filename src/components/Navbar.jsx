import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

function Navbar({ onMenuClick }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <nav className="app-navbar">

            <button
                className="btn menu-button"
                onClick={onMenuClick}
                aria-label="Toggle sidebar"
            >
                ☰
            </button>

            <span className="navbar-brand">
                🚌 TransitPulse
            </span>

            <div className="ms-auto d-flex align-items-center">

                <span className="welcome-text">
                    Welcome, {user?.name || "Commuter"}
                </span>

                <button
                    className="btn btn-light logout-button"
                    onClick={handleLogout}
                >
                    Logout
                </button>

            </div>

        </nav>
    );
}

export default Navbar;