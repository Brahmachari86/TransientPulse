import React, { useEffect, useCallback, useState } from "react";
import api from "../services/api";
import MainLayout from "../components/MainLayout";

const Dashboard = () => {
    const [routes, setRoutes] = useState([]);
    const [reports, setReports] = useState([]);
    const [predictions, setPredictions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const extractArray = (response) => {
        if (Array.isArray(response.data)) return response.data;
        return response.data?.data ?? [];
    };

    const fetchDashboardData = useCallback(async () => {
        setRefreshing(true);

        try {
            setError("");

            const results = await Promise.allSettled([
                api.get("/routes"),
                api.get("/reports"),
                api.get("/predictions")
            ]);

            if (results[0].status === "fulfilled") {
                setRoutes(extractArray(results[0].value));
            }

            if (results[1].status === "fulfilled") {
                setReports(extractArray(results[1].value));
            }

            if (results[2].status === "fulfilled") {
                setPredictions(extractArray(results[2].value));
            }

            if (results.every(result => result.status === "rejected")) {
                setError("Unable to load dashboard data. Please check your backend.");
            }

        } catch (err) {
            console.error("Dashboard error:", err);
            setError("Unable to load dashboard information.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();

        const interval = setInterval(fetchDashboardData, 30000);

        return () => clearInterval(interval);
    }, [fetchDashboardData]);

    const getDelay = (prediction) =>
        Number(
            prediction.estimatedDelayMinutes ??
            prediction.predictedDelay ??
            prediction.averageDelay ??
            0
        );

    const totalDelay = predictions.reduce(
        (total, prediction) => total + getDelay(prediction),
        0
    );

    const averageDelay = predictions.length
        ? Math.round(totalDelay / predictions.length)
        : 0;

    const activeRoutes = routes.filter(
        route => route.active !== false
    ).length;

    const getRouteNumber = (item) =>
        item.routeNumber ?? item.route?.routeNumber ?? item.routeId ?? "-";

    const getStopName = (item) =>
        item.stopName ?? item.stop?.stopName ?? "-";

    const getReportType = (report) =>
        report.reportType ?? report.reportTypeName ?? "-";

    const getDate = (value) => {
        if (!value) return "-";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "-";

        return date.toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    const statistics = [
        {
            title: "Total Routes",
            value: routes.length,
            subtitle: `${activeRoutes} active routes`,
            icon: "🚌",
            color: "primary"
        },
        {
            title: "Commuter Reports",
            value: reports.length,
            subtitle: "Reports submitted by commuters",
            icon: "📢",
            color: "success"
        },
        {
            title: "Predictions",
            value: predictions.length,
            subtitle: "Available delay predictions",
            icon: "📊",
            color: "info"
        },
        {
            title: "Average Delay",
            value: `${averageDelay} min`,
            subtitle: "Across available predictions",
            icon: "⏱️",
            color: "danger"
        }
    ];

    if (loading) {
        return (
            <MainLayout>
                <div className="container-fluid text-center py-5">
                    <div className="spinner-border text-primary"></div>
                    <h5 className="mt-3">Loading TransitPulse Dashboard...</h5>
                </div>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <div className="container-fluid py-4 dashboard-page">

                {/* HEADER */}

                <div className="dashboard-header d-flex justify-content-between align-items-center flex-wrap mb-4">
                    <div>
                        <h2 className="fw-bold mb-1">
                            Welcome to TransitPulse 👋
                        </h2>
                        <p className="text-muted mb-0">
                            Monitor routes, commuter reports and transport delays.
                        </p>
                    </div>

                    <button
                        className="btn btn-primary mt-3 mt-md-0"
                        onClick={fetchDashboardData}
                        disabled={refreshing}
                    >
                        {refreshing ? "Refreshing..." : "↻ Refresh Dashboard"}
                    </button>
                </div>

                {error && (
                    <div className="alert alert-warning">
                        {error}
                    </div>
                )}

                {/* STATISTICS */}

                <div className="row g-4 mb-4">

                    {statistics.map((item) => (
                        <div className="col-12 col-sm-6 col-xl-3" key={item.title}>
                            <div className={`card dashboard-stat-card stat-${item.color} h-100`}>
                                <div className="card-body d-flex justify-content-between align-items-center">

                                    <div>
                                        <p className="text-muted mb-2">
                                            {item.title}
                                        </p>

                                        <h2 className="fw-bold mb-2">
                                            {item.value}
                                        </h2>

                                        <small className="text-muted">
                                            {item.subtitle}
                                        </small>
                                    </div>

                                    <div className="stat-icon">
                                        {item.icon}
                                    </div>

                                </div>
                            </div>
                        </div>
                    ))}

                </div>

                {/* ROUTES */}

                <div className="card dashboard-section mb-4">

                    <div className="card-header dashboard-title">
                        <h5 className="mb-0">🚌 Available Routes</h5>
                    </div>

                    <div className="card-body">

                        {routes.length === 0 ? (
                            <p className="text-muted text-center py-3">
                                No routes available.
                            </p>
                        ) : (
                            <div className="row g-3">
                                {routes.slice(0, 6).map((route, index) => (
                                    <div
                                        className="col-12 col-md-6 col-xl-4"
                                        key={route.id ?? route.routeId ?? index}
                                    >
                                        <div className="route-overview-card h-100">

                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <h6 className="fw-bold mb-0">
                                                    Route {route.routeNumber ?? "-"}
                                                </h6>

                                                <span className={`badge ${
                                                    route.active === false
                                                        ? "bg-secondary"
                                                        : "bg-success"
                                                }`}>
                                                    {route.active === false ? "Inactive" : "Active"}
                                                </span>
                                            </div>

                                            <h6 className="mb-2">
                                                {route.routeName ?? "Transport Route"}
                                            </h6>

                                            <p className="text-muted mb-3">
                                                {route.source ?? route.startLocation ?? "-"}
                                                {" → "}
                                                {route.destination ?? route.endLocation ?? "-"}
                                            </p>

                                            <span className="badge bg-info text-dark">
                                                {route.transportType ?? "Transport"}
                                            </span>

                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                    </div>
                </div>

                {/* PREDICTIONS */}

                <div className="card dashboard-section mb-4">

                    <div className="card-header dashboard-title prediction-title">
                        <h5 className="mb-0">📊 Latest Delay Predictions</h5>
                    </div>

                    <div className="card-body">

                        <div className="table-responsive">
                            <table className="table table-hover align-middle dashboard-table">

                                <thead>
                                    <tr>
                                        <th>Route</th>
                                        <th>Stop</th>
                                        <th>Estimated Delay</th>
                                        <th>Confidence</th>
                                        <th>Last Updated</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {predictions.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="text-center py-4">
                                                No predictions available.
                                            </td>
                                        </tr>
                                    ) : (
                                        predictions.slice(0, 5).map((prediction, index) => (
                                            <tr key={prediction.id ?? prediction.predictionId ?? index}>
                                                <td>{getRouteNumber(prediction)}</td>

                                                <td>{getStopName(prediction)}</td>

                                                <td>
                                                    <span className={`badge ${
                                                        getDelay(prediction) > 15
                                                            ? "bg-danger"
                                                            : getDelay(prediction) > 5
                                                                ? "bg-warning text-dark"
                                                                : "bg-success"
                                                    }`}>
                                                        {getDelay(prediction)} min
                                                    </span>
                                                </td>

                                                <td>
                                                    {prediction.confidenceScore != null
                                                        ? `${prediction.confidenceScore}%`
                                                        : prediction.confidence ?? "-"}
                                                </td>

                                                <td>
                                                    {getDate(
                                                        prediction.updatedAt ??
                                                        prediction.lastUpdated ??
                                                        prediction.createdAt
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>

                            </table>
                        </div>

                    </div>
                </div>

                {/* REPORTS */}

                <div className="card dashboard-section mb-4">

                    <div className="card-header dashboard-title report-title">
                        <h5 className="mb-0">📢 Recent Commuter Reports</h5>
                    </div>

                    <div className="card-body">

                        <div className="table-responsive">
                            <table className="table table-hover align-middle dashboard-table">

                                <thead>
                                    <tr>
                                        <th>Route</th>
                                        <th>Stop</th>
                                        <th>Report Type</th>
                                        <th>Delay</th>
                                        <th>Reported At</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {reports.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="text-center py-4">
                                                No commuter reports available.
                                            </td>
                                        </tr>
                                    ) : (
                                        reports.slice(0, 5).map((report, index) => (
                                            <tr key={report.id ?? report.reportId ?? index}>
                                                <td>{getRouteNumber(report)}</td>

                                                <td>{getStopName(report)}</td>

                                                <td>
                                                    <span className="badge bg-secondary">
                                                        {getReportType(report)}
                                                    </span>
                                                </td>

                                                <td>
                                                    {report.reportedDelayMinutes ?? 0} min
                                                </td>

                                                <td>
                                                    {getDate(
                                                        report.createdAt ??
                                                        report.reportedAt
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>

                            </table>
                        </div>

                    </div>
                </div>

                {/* FOOTER */}

                <div className="dashboard-footer text-center py-4">
                    <p className="mb-1">
                        TransitPulse | Local Transport Delay Crowdsourcing System
                    </p>

                    <small>
                        Dashboard refreshes automatically every 30 seconds.
                    </small>
                </div>

            </div>
        </MainLayout>
    );
};

export default Dashboard;