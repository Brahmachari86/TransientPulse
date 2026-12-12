import { useState } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

function MainLayout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const toggleSidebar = () => {
        setSidebarOpen((previous) => !previous);
    };

    const closeSidebar = () => {
        setSidebarOpen(false);
    };

    return (
        <div className="app-layout">

            <Navbar onMenuClick={toggleSidebar} />

            <Sidebar
                isOpen={sidebarOpen}
                onClose={closeSidebar}
            />

            <main className="main-content">
                {children}
            </main>

        </div>
    );
}

export default MainLayout;