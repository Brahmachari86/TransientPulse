import React, { useEffect, useState } from "react";
import api from "../services/api";
import ScheduleManagement from "../components/ScheduleManagement";
import RouteStopManagement from "../components/RouteStopManagement";

const AdminDashboard = () => {
    const [users, setUsers] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [reports, setReports] = useState([]);
    const [stops, setStops] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [routeError, setRouteError] = useState("");

    const [editingRouteId, setEditingRouteId] = useState(null);
    const [editingStopId, setEditingStopId] = useState(null);

    const [routeForm, setRouteForm] = useState({
        routeNumber: "",
        routeName: "",
        transportType: "BUS",
        source: "",
        destination: ""
    });

    const [stopForm, setStopForm] = useState({
        stopName: "",
        latitude: "",
        longitude: ""
    });

    const formatDate = (dateValue) => {
        if (!dateValue) return "-";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return "-";

        return date.toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    const getArray = (response) => {
        if (Array.isArray(response.data)) {
            return response.data;
        }

        return response.data?.data ?? [];
    };

    // FETCH ADMIN DATA
    const fetchAdminData = async () => {
        try {
            setLoading(true);
            setError("");

            const [
                usersResponse,
                routesResponse,
                reportsResponse,
                stopsResponse
            ] = await Promise.all([
                api.get("/admin/users"),
                api.get("/admin/routes"),
                api.get("/admin/reports"),
                api.get("/stops")
            ]);

            setUsers(getArray(usersResponse));
            setRoutes(getArray(routesResponse));
            setReports(getArray(reportsResponse));
            setStops(getArray(stopsResponse));

        } catch (err) {
            console.error("Error fetching admin data:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load admin dashboard data."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAdminData();
    }, []);

    // DELETE USER
    const handleDeleteUser = async (userId) => {
        if (!window.confirm("Are you sure you want to delete this user?")) {
            return;
        }

        try {
            await api.delete(`/admin/users/${userId}`);

            setSuccess("User deleted successfully.");
            fetchAdminData();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to delete user."
            );
        }
    };

    // ROUTE MANAGEMENT

    const handleRouteChange = (e) => {
        const { name, value } = e.target;

        setRouteForm((previous) => ({
            ...previous,
            [name]: value
        }));

        setRouteError("");
        setError("");
    };

    const resetRouteForm = () => {
        setRouteForm({
            routeNumber: "",
            routeName: "",
            transportType: "BUS",
            source: "",
            destination: ""
        });

        setEditingRouteId(null);
        setRouteError("");
    };

    const handleRouteSubmit = async (e) => {
        e.preventDefault();

        setRouteError("");
        setError("");
        setSuccess("");

        // REMOVE EXTRA SPACES
        const source = routeForm.source.trim().replace(/\s+/g, " ");
        const destination = routeForm.destination.trim().replace(/\s+/g, " ");
        const routeName = routeForm.routeName.trim().replace(/\s+/g, " ");

        // VALIDATE SOURCE AND DESTINATION
        if (!source || !destination || !routeName) {
            setRouteError(
                "Route Name, Source and Destination are required."
            );
            return;
        }

        // SOURCE AND DESTINATION CANNOT BE SAME
        if (source.toLowerCase() === destination.toLowerCase()) {
            setRouteError(
                "Source and Destination cannot be the same."
            );
            return;
        }

        // EXPECTED ROUTE NAME
        const expectedRouteName = `${source} to ${destination}`;

        // VALIDATE ROUTE NAME
        if (
            routeName.toLowerCase() !==
            expectedRouteName.toLowerCase()
        ) {
            setRouteError(
                `Invalid Route Name! Expected: ${expectedRouteName}`
            );
            return;
        }

        // PREPARE REQUEST DATA
        const requestData = {
            ...routeForm,
            routeNumber: routeForm.routeNumber.trim(),
            routeName: expectedRouteName,
            source: source,
            destination: destination
        };

        try {
            if (editingRouteId !== null) {
                await api.put(
                    `/routes/${editingRouteId}`,
                    requestData
                );

                setSuccess("Route updated successfully.");

            } else {
                await api.post("/routes", requestData);

                setSuccess("Route added successfully.");
            }

            resetRouteForm();
            await fetchAdminData();

        } catch (err) {
            console.error("Error saving route:", err);

            const backendMessage =
                err.response?.data?.message ||
                err.response?.data?.error ||
                (typeof err.response?.data === "string"
                    ? err.response.data
                    : "");

            setRouteError(
                backendMessage || "Failed to save route."
            );
        }
    };

    const handleEditRoute = (route) => {
        setEditingRouteId(route.id ?? route.routeId);

        setRouteForm({
            routeNumber: route.routeNumber ?? "",
            routeName: route.routeName ?? "",
            transportType: route.transportType ?? "BUS",
            source: route.source ?? "",
            destination: route.destination ?? ""
        });

        setRouteError("");
        setError("");

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDeactivateRoute = async (routeId) => {
        if (!window.confirm("Are you sure you want to deactivate this route?")) {
            return;
        }

        try {
            await api.delete(`/routes/${routeId}`);

            setSuccess("Route deactivated successfully.");
            fetchAdminData();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to deactivate route."
            );
        }
    };

    // STOP MANAGEMENT

    const handleStopChange = (e) => {
        const { name, value } = e.target;

        setStopForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const resetStopForm = () => {
        setStopForm({
            stopName: "",
            latitude: "",
            longitude: ""
        });

        setEditingStopId(null);
    };

    const handleStopSubmit = async (e) => {
        e.preventDefault();

        const requestData = {
            stopName: stopForm.stopName.trim(),
            latitude: Number(stopForm.latitude),
            longitude: Number(stopForm.longitude)
        };

        if (
            !requestData.stopName ||
            !Number.isFinite(requestData.latitude) ||
            requestData.latitude < -90 ||
            requestData.latitude > 90 ||
            !Number.isFinite(requestData.longitude) ||
            requestData.longitude < -180 ||
            requestData.longitude > 180
        ) {
            setError("Please enter valid stop details and coordinates.");
            return;
        }

        try {
            if (editingStopId !== null) {
                await api.put(`/stops/${editingStopId}`, requestData);
                setSuccess("Stop updated successfully.");
            } else {
                await api.post("/stops", requestData);
                setSuccess("Stop added successfully.");
            }

            resetStopForm();
            fetchAdminData();

        } catch (err) {
            console.error("Error saving stop:", err);

            setError(
                err.response?.data?.message ||
                "Failed to save stop."
            );
        }
    };

    const handleEditStop = (stop) => {
        setEditingStopId(stop.id);

        setStopForm({
            stopName: stop.stopName ?? "",
            latitude: stop.latitude ?? "",
            longitude: stop.longitude ?? ""
        });

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDeleteStop = async (stopId) => {
        if (!window.confirm("Are you sure you want to delete this stop?")) {
            return;
        }

        try {
            await api.delete(`/stops/${stopId}`);

            setSuccess("Stop deleted successfully.");
            fetchAdminData();

        } catch (err) {
            console.error("Error deleting stop:", err);

            setError(
                err.response?.data?.message ||
                "Failed to delete stop. It may be associated with an existing route."
            );
        }
    };

    // DELETE REPORT
    const handleDeleteReport = async (reportId) => {
        if (!window.confirm("Are you sure you want to delete this report?")) {
            return;
        }

        try {
            await api.delete(`/admin/reports/${reportId}`);

            setSuccess("Report deleted successfully.");
            fetchAdminData();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to delete report."
            );
        }
    };

    if (loading) {
        return (
            <div className="container mt-5 text-center">
                <div className="spinner-border text-primary"></div>
                <p className="mt-2">Loading Admin Dashboard...</p>
            </div>
        );
    }

    return (
        <div className="container-fluid py-4">

            {/* HEADER */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold">Admin Dashboard</h2>
                    <p className="text-muted">
                        Manage users, routes, stops, schedules and reports.
                    </p>
                </div>

                <button
                    className="btn btn-primary"
                    onClick={fetchAdminData}
                >
                    Refresh Dashboard
                </button>
            </div>

            {error && (
                <div className="alert alert-danger alert-dismissible">
                    {error}
                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setError("")}
                    ></button>
                </div>
            )}

            {success && (
                <div className="alert alert-success alert-dismissible">
                    {success}
                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setSuccess("")}
                    ></button>
                </div>
            )}

            {/* SUMMARY CARDS */}
            <div className="row mb-4">

                <div className="col-md-3 mb-3">
                    <div className="card shadow-sm border-0">
                        <div className="card-body">
                            <h6 className="text-muted">Total Users</h6>
                            <h2 className="fw-bold text-primary">
                                {users.length}
                            </h2>
                        </div>
                    </div>
                </div>

                <div className="col-md-3 mb-3">
                    <div className="card shadow-sm border-0">
                        <div className="card-body">
                            <h6 className="text-muted">Total Routes</h6>
                            <h2 className="fw-bold text-success">
                                {routes.length}
                            </h2>
                        </div>
                    </div>
                </div>

                <div className="col-md-3 mb-3">
                    <div className="card shadow-sm border-0">
                        <div className="card-body">
                            <h6 className="text-muted">Total Stops</h6>
                            <h2 className="fw-bold text-info">
                                {stops.length}
                            </h2>
                        </div>
                    </div>
                </div>

                <div className="col-md-3 mb-3">
                    <div className="card shadow-sm border-0">
                        <div className="card-body">
                            <h6 className="text-muted">Total Reports</h6>
                            <h2 className="fw-bold text-danger">
                                {reports.length}
                            </h2>
                        </div>
                    </div>
                </div>

            </div>

            {/* USER MANAGEMENT */}
            <div className="card shadow-sm border-0 mb-4">
                <div className="card-header bg-primary text-white py-3">
                    <h5 className="mb-0">User Management</h5>
                </div>

                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Reputation</th>
                                    <th>Registered</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {users.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="text-center">
                                            No users found.
                                        </td>
                                    </tr>
                                ) : (
                                    users.map((user) => (
                                        <tr key={user.id}>
                                            <td>{user.id}</td>
                                            <td>{user.name}</td>
                                            <td>{user.email}</td>
                                            <td>
                                                <span className={`badge ${
                                                    user.role === "ROLE_ADMIN"
                                                        ? "bg-danger"
                                                        : "bg-secondary"
                                                }`}>
                                                    {user.role ?? "-"}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="badge bg-info text-dark">
                                                    {user.reputationScore ?? 0}
                                                </span>
                                            </td>
                                            <td>{formatDate(user.createdAt)}</td>
                                            <td>
                                                <button
                                                    className="btn btn-sm btn-danger"
                                                    onClick={() => handleDeleteUser(user.id)}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* ROUTE FORM */}
            <div className="card shadow-sm border-0 mb-4">
                <div className="card-header bg-success text-white py-3">
                    <h5 className="mb-0">
                        {editingRouteId !== null ? "Edit Route" : "Add New Route"}
                    </h5>
                </div>

                <div className="card-body">
                    <form onSubmit={handleRouteSubmit}>
                        <div className="row">

                            <div className="col-md-6 mb-3">
                                <label className="form-label">Route Number</label>
                                <input
                                    type="text"
                                    name="routeNumber"
                                    className="form-control"
                                    value={routeForm.routeNumber}
                                    onChange={handleRouteChange}
                                    required
                                />
                            </div>

                            <div className="col-md-6 mb-3">
                                <label className="form-label">Route Name</label>
                                <input
                                    type="text"
                                    name="routeName"
                                    className="form-control"
                                    placeholder="Example: Kukatpally to Secunderabad"
                                    value={routeForm.routeName}
                                    onChange={handleRouteChange}
                                    required
                                />
                                <small className="text-muted">
                                    Format: Source to Destination
                                </small>
                            </div>

                            <div className="col-md-6 mb-3">
                                <label className="form-label">Transport Type</label>
                                <select
                                    name="transportType"
                                    className="form-select"
                                    value={routeForm.transportType}
                                    onChange={handleRouteChange}
                                    required
                                >
                                    <option value="BUS">BUS</option>
                                    <option value="TRAIN">TRAIN</option>
                                    <option value="METRO">METRO</option>
                                    <option value="AUTO">AUTO</option>
                                    <option value="OTHER">OTHER</option>
                                </select>
                            </div>

                            <div className="col-md-6 mb-3">
                                <label className="form-label">Source</label>
                                <input
                                    type="text"
                                    name="source"
                                    className="form-control"
                                    placeholder="Example: Kukatpally"
                                    value={routeForm.source}
                                    onChange={handleRouteChange}
                                    required
                                />
                            </div>

                            <div className="col-md-6 mb-3">
                                <label className="form-label">Destination</label>
                                <input
                                    type="text"
                                    name="destination"
                                    className="form-control"
                                    placeholder="Example: Secunderabad"
                                    value={routeForm.destination}
                                    onChange={handleRouteChange}
                                    required
                                />
                            </div>

                        </div>

                        <button type="submit" className="btn btn-success me-2">
                            {editingRouteId !== null ? "Update Route" : "Add Route"}
                        </button>

                        {editingRouteId !== null && (
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={resetRouteForm}
                            >
                                Cancel
                            </button>
                        )}
                    </form>

                    {/* ROUTE VALIDATION ERROR */}
                    {routeError && (
                        <div
                            className="alert alert-danger mt-3 mb-0"
                            role="alert"
                        >
                            {routeError}
                        </div>
                    )}
                </div>
            </div>

            {/* ROUTE LIST */}
            <div className="card shadow-sm border-0 mb-4">
                <div className="card-header bg-dark text-white py-3">
                    <h5 className="mb-0">Route Management</h5>
                </div>

                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Route Number</th>
                                    <th>Route Name</th>
                                    <th>Transport</th>
                                    <th>Source</th>
                                    <th>Destination</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {routes.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="text-center">
                                            No routes found.
                                        </td>
                                    </tr>
                                ) : (
                                    routes.map((route) => {
                                        const routeId = route.id ?? route.routeId;
                                        const isActive = route.active ?? true;

                                        return (
                                            <tr key={routeId}>
                                                <td>{routeId}</td>
                                                <td>{route.routeNumber}</td>
                                                <td>{route.routeName}</td>
                                                <td>{route.transportType}</td>
                                                <td>{route.source}</td>
                                                <td>{route.destination}</td>
                                                <td>
                                                    <span className={`badge ${
                                                        isActive ? "bg-success" : "bg-secondary"
                                                    }`}>
                                                        {isActive ? "Active" : "Inactive"}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button
                                                        className="btn btn-sm btn-warning me-2 mb-1"
                                                        disabled={!isActive}
                                                        onClick={() => handleEditRoute(route)}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        className="btn btn-sm btn-danger mb-1"
                                                        disabled={!isActive}
                                                        onClick={() => handleDeactivateRoute(routeId)}
                                                    >
                                                        Deactivate
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* STOP FORM */}
            <div className="card shadow-sm border-0 mb-4">
                <div className="card-header bg-info text-dark py-3">
                    <h5 className="mb-0">
                        {editingStopId !== null ? "Edit Stop" : "Add New Stop"}
                    </h5>
                </div>

                <div className="card-body">
                    <form onSubmit={handleStopSubmit}>
                        <div className="row">

                            <div className="col-md-4 mb-3">
                                <label className="form-label">Stop Name</label>
                                <input
                                    type="text"
                                    name="stopName"
                                    className="form-control"
                                    placeholder="Enter stop name"
                                    value={stopForm.stopName}
                                    onChange={handleStopChange}
                                    required
                                />
                            </div>

                            <div className="col-md-4 mb-3">
                                <label className="form-label">Latitude</label>
                                <input
                                    type="number"
                                    name="latitude"
                                    className="form-control"
                                    placeholder="Example: 17.4849"
                                    step="any"
                                    min="-90"
                                    max="90"
                                    value={stopForm.latitude}
                                    onChange={handleStopChange}
                                    required
                                />
                            </div>

                            <div className="col-md-4 mb-3">
                                <label className="form-label">Longitude</label>
                                <input
                                    type="number"
                                    name="longitude"
                                    className="form-control"
                                    placeholder="Example: 78.4138"
                                    step="any"
                                    min="-180"
                                    max="180"
                                    value={stopForm.longitude}
                                    onChange={handleStopChange}
                                    required
                                />
                            </div>

                        </div>

                        <button type="submit" className="btn btn-info me-2">
                            {editingStopId !== null ? "Update Stop" : "Add Stop"}
                        </button>

                        {editingStopId !== null && (
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={resetStopForm}
                            >
                                Cancel
                            </button>
                        )}
                    </form>
                </div>
            </div>

            {/* STOP LIST */}
            <div className="card shadow-sm border-0 mb-4">
                <div className="card-header bg-dark text-white py-3">
                    <h5 className="mb-0">Stop Management</h5>
                </div>

                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>Stop ID</th>
                                    <th>Stop Name</th>
                                    <th>Latitude</th>
                                    <th>Longitude</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {stops.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="text-center">
                                            No stops found.
                                        </td>
                                    </tr>
                                ) : (
                                    stops.map((stop) => (
                                        <tr key={stop.id}>
                                            <td>{stop.id}</td>
                                            <td>{stop.stopName}</td>
                                            <td>{stop.latitude}</td>
                                            <td>{stop.longitude}</td>
                                            <td>
                                                <button
                                                    className="btn btn-sm btn-warning me-2 mb-1"
                                                    onClick={() => handleEditStop(stop)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="btn btn-sm btn-danger mb-1"
                                                    onClick={() => handleDeleteStop(stop.id)}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* ROUTE-STOP MANAGEMENT */}
            <RouteStopManagement />

            {/* SCHEDULE MANAGEMENT */}
            <ScheduleManagement />

            {/* REPORT MANAGEMENT */}
            <div className="card shadow-sm border-0 mb-4">
                <div className="card-header bg-danger text-white py-3">
                    <h5 className="mb-0">Report Management</h5>
                </div>

                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-bordered table-hover align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Route</th>
                                    <th>Stop</th>
                                    <th>Report Type</th>
                                    <th>Delay (Minutes)</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {reports.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="text-center">
                                            No reports found.
                                        </td>
                                    </tr>
                                ) : (
                                    reports.map((report) => (
                                        <tr key={report.id}>
                                            <td>{report.id}</td>
                                            <td>
                                                {report.routeNumber ??
                                                    report.route?.routeNumber ??
                                                    report.routeId ??
                                                    "-"}
                                            </td>
                                            <td>
                                                {report.stopName ??
                                                    report.stop?.stopName ??
                                                    report.stopId ??
                                                    "-"}
                                            </td>
                                            <td>{report.reportType}</td>
                                            <td>{report.reportedDelayMinutes ?? 0}</td>
                                            <td>
                                                <button
                                                    className="btn btn-sm btn-danger"
                                                    onClick={() => handleDeleteReport(report.id)}
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

        </div>
    );
};

// DEFAULT EXPORT
export default AdminDashboard;