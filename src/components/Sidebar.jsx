import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Sidebar({ isOpen, onClose }) {

    const { user } = useAuth();

    // Identify logged-in user's role
    const role = String(
        user?.role?.name ||
        user?.role?.authority ||
        user?.role ||
        ""
    ).toUpperCase();

    const isAdmin = role.includes("ADMIN");

    const menuItems = [
        { name: "Dashboard", path: "/dashboard", icon: "🏠" },
        { name: "Home", path: "/home", icon: "🌐" },
        { name: "Routes", path: "/routes", icon: "🚌" },
        { name: "Reports", path: "/reports", icon: "📢" },
        { name: "Predictions", path: "/predictions", icon: "📊" },
        { name: "Recommendations", path: "/recommendations", icon: "⭐" },
        {
            name: "Admin",
            path: "/admin",
            icon: "⚙️",
            adminOnly: true
        }
    ];

    // Hide admin menu from normal users
    const visibleMenuItems = menuItems.filter(
        item => !item.adminOnly || isAdmin
    );

    return (
        <>
            <div
                className={`sidebar-overlay ${isOpen ? "show" : ""}`}
                onClick={onClose}
            />

            <aside className={`sidebar ${isOpen ? "open" : ""}`}>

                <div className="sidebar-heading">
                    <h5>TransitPulse Menu</h5>
                </div>

                <div className="sidebar-menu">

                    {visibleMenuItems.map((item) => (

                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={onClose}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? "active" : ""}`
                            }
                        >
                            <span className="sidebar-icon">
                                {item.icon}
                            </span>

                            <span>{item.name}</span>

                        </NavLink>

                    ))}

                </div>

            </aside>
        </>
    );
}

export default Sidebar;