import { useCallback, useEffect, useState } from "react";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";

import api from "../services/api";
import MainLayout from "../components/MainLayout";

function Predictions() {
    const [predictions, setPredictions] = useState([]);
    const [routes, setRoutes] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState("");
    const [connected, setConnected] = useState(false);
    const [socketError, setSocketError] = useState("");

    const [selectedRoute, setSelectedRoute] = useState("");
    const [searchStop, setSearchStop] = useState("");

    const extractData = (response) =>
        response.data?.data ?? response.data;

    const getErrorMessage = (err, fallback) =>
        err.response?.data?.message ||
        err.response?.data?.error ||
        fallback;

    // FETCH PREDICTIONS AND ROUTES

    const fetchData = useCallback(async (showRefresh = false) => {
        try {
            if (showRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const [predictionResponse, routeResponse] =
                await Promise.all([
                    api.get("/predictions"),
                    api.get("/routes")
                ]);

            const predictionData = extractData(predictionResponse);
            const routeData = extractData(routeResponse);

            if (!Array.isArray(predictionData)) {
                throw new Error("Invalid prediction data received.");
            }

            setPredictions(predictionData);
            setRoutes(Array.isArray(routeData) ? routeData : []);

        } catch (err) {
            console.error("Prediction loading error:", err);

            setError(
                getErrorMessage(
                    err,
                    err.message || "Unable to load predictions. Please try again."
                )
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // WEBSOCKET CONNECTION

    useEffect(() => {
        if (loading || routes.length === 0) return;

        let mounted = true;

        const client = new Client({
            webSocketFactory: () =>
                new SockJS("http://localhost:7979/ws"),

            reconnectDelay: 5000,

            onConnect: () => {
                if (!mounted) return;

                console.log("Prediction WebSocket connected");

                setConnected(true);
                setSocketError("");

                routes.forEach((route) => {
                    const routeId = route.routeId ?? route.id;

                    if (!routeId) return;

                    client.subscribe(
                        `/topic/predictions/${routeId}`,
                        (message) => {
                            try {
                                const updatedPrediction =
                                    JSON.parse(message.body);

                                if (
                                    updatedPrediction.routeId == null ||
                                    updatedPrediction.stopId == null
                                ) {
                                    console.error(
                                        "Invalid prediction received:",
                                        updatedPrediction
                                    );
                                    return;
                                }

                                console.log(
                                    "Live prediction received:",
                                    updatedPrediction
                                );

                                setPredictions((previous) => {
                                    const existingIndex =
                                        previous.findIndex(
                                            (item) =>
                                                String(item.routeId) ===
                                                    String(updatedPrediction.routeId) &&
                                                String(item.stopId) ===
                                                    String(updatedPrediction.stopId)
                                        );

                                    if (existingIndex !== -1) {
                                        const updated = [...previous];

                                        updated[existingIndex] =
                                            updatedPrediction;

                                        return updated;
                                    }

                                    return [
                                        updatedPrediction,
                                        ...previous
                                    ];
                                });

                            } catch (err) {
                                console.error(
                                    "Invalid WebSocket message:",
                                    err
                                );
                            }
                        }
                    );
                });
            },

            onDisconnect: () => {
                if (mounted) {
                    setConnected(false);
                }
            },

            onWebSocketClose: () => {
                if (mounted) {
                    setConnected(false);
                    setSocketError(
                        "Live connection lost. Reconnecting..."
                    );
                }
            },

            onWebSocketError: () => {
                if (mounted) {
                    setConnected(false);
                    setSocketError(
                        "Unable to connect to live updates."
                    );
                }
            },

            onStompError: (frame) => {
                console.error("STOMP error:", frame.headers.message);

                if (mounted) {
                    setConnected(false);
                    setSocketError(
                        "Live update connection error."
                    );
                }
            }
        });

        client.activate();

        return () => {
            mounted = false;
            client.deactivate();
        };

    }, [loading, routes]);

    // ROUTE NAME

    const getRouteName = (routeId) => {
        const route = routes.find(
            (item) =>
                String(item.routeId ?? item.id) ===
                String(routeId)
        );

        return route
            ? `Route ${route.routeNumber ?? routeId}`
            : `Route ${routeId ?? "Unknown"}`;
    };

    // CONFIDENCE FORMATTING

    const getConfidence = (score) => {
        const value = Number(score ?? 0);

        if (!Number.isFinite(value)) return 0;

        return Math.min(
            100,
            Math.max(0, value <= 1 ? value * 100 : value)
        );
    };

    // DATE FORMATTING

    const formatDateTime = (dateTime) => {
        if (!dateTime) return "-";

        const date = new Date(dateTime);

        if (Number.isNaN(date.getTime())) return "-";

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    };

    // DELAY STATUS

    const getDelayStatus = (delay) => {
        if (delay <= 5) {
            return {
                label: "On Time",
                badge: "bg-success",
                color: "text-success"
            };
        }

        if (delay <= 15) {
            return {
                label: "Moderate Delay",
                badge: "bg-warning text-dark",
                color: "text-warning"
            };
        }

        return {
            label: "High Delay",
            badge: "bg-danger",
            color: "text-danger"
        };
    };

    // SAFE DELAY VALUE

    const getDelay = (prediction) => {
        const delay = Number(
            prediction.estimatedDelayMinutes ?? 0
        );

        return Number.isFinite(delay) ? Math.max(0, delay) : 0;
    };

    // STATISTICS

    const totalPredictions = predictions.length;

    const averageDelay = totalPredictions
        ? (
            predictions.reduce(
                (total, item) => total + getDelay(item),
                0
            ) / totalPredictions
        ).toFixed(1)
        : "0.0";

    const highestDelay = totalPredictions
        ? Math.max(...predictions.map(getDelay))
        : 0;

    const averageConfidence = totalPredictions
        ? (
            predictions.reduce(
                (total, item) =>
                    total + getConfidence(item.confidenceScore),
                0
            ) / totalPredictions
        ).toFixed(1)
        : "0.0";

    // FILTER PREDICTIONS

    const filteredPredictions = predictions.filter((prediction) => {
        const routeMatches =
            !selectedRoute ||
            String(prediction.routeId) === selectedRoute;

        const stopMatches =
            !searchStop ||
            String(prediction.stopName ?? "")
                .toLowerCase()
                .includes(searchStop.toLowerCase().trim());

        return routeMatches && stopMatches;
    });

    // RESET FILTERS

    const resetFilters = () => {
        setSelectedRoute("");
        setSearchStop("");
    };

    return (
        <MainLayout>
            <div className="container-fluid predictions-page">

                {/* HEADER */}

                <div className="prediction-header mb-4">
                    <div>
                        <h2 className="fw-bold">
                            📊 Delay Predictions
                        </h2>

                        <p className="text-muted mb-0">
                            Monitor transport delays and receive real-time prediction updates.
                        </p>
                    </div>

                    <div className="d-flex align-items-center gap-2 flex-wrap mt-3">

                        <span className={`badge fs-6 ${
                            connected ? "bg-success" : "bg-danger"
                        }`}>
                            {connected
                                ? "● Live Connected"
                                : "● Disconnected"}
                        </span>

                        <button
                            className="btn btn-outline-primary"
                            onClick={() => fetchData(true)}
                            disabled={loading || refreshing}
                        >
                            {refreshing ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Refreshing...
                                </>
                            ) : (
                                "↻ Refresh"
                            )}
                        </button>

                    </div>
                </div>

                {/* ERROR */}

                {error && (
                    <div className="alert alert-danger d-flex justify-content-between align-items-center">
                        <span>{error}</span>

                        <button
                            className="btn btn-sm btn-danger"
                            onClick={() => fetchData(true)}
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* WEBSOCKET ERROR */}

                {socketError && (
                    <div className="alert alert-warning">
                        {socketError}
                    </div>
                )}

                {/* STATISTICS */}

                <div className="row mb-4">

                    <div className="col-xl-3 col-md-6 mb-3">
                        <div className="card prediction-stat-card prediction-stat-blue">
                            <div className="card-body">
                                <p className="text-muted mb-2">
                                    Total Predictions
                                </p>
                                <h2 className="fw-bold">
                                    {totalPredictions}
                                </h2>
                                <span>📊</span>
                            </div>
                        </div>
                    </div>

                    <div className="col-xl-3 col-md-6 mb-3">
                        <div className="card prediction-stat-card prediction-stat-warning">
                            <div className="card-body">
                                <p className="text-muted mb-2">
                                    Average Delay
                                </p>
                                <h2 className="fw-bold">
                                    {averageDelay} min
                                </h2>
                                <span>⏱️</span>
                            </div>
                        </div>
                    </div>

                    <div className="col-xl-3 col-md-6 mb-3">
                        <div className="card prediction-stat-card prediction-stat-danger">
                            <div className="card-body">
                                <p className="text-muted mb-2">
                                    Highest Delay
                                </p>
                                <h2 className="fw-bold">
                                    {highestDelay} min
                                </h2>
                                <span>🚨</span>
                            </div>
                        </div>
                    </div>

                    <div className="col-xl-3 col-md-6 mb-3">
                        <div className="card prediction-stat-card prediction-stat-success">
                            <div className="card-body">
                                <p className="text-muted mb-2">
                                    Average Confidence
                                </p>
                                <h2 className="fw-bold">
                                    {averageConfidence}%
                                </h2>
                                <span>🎯</span>
                            </div>
                        </div>
                    </div>

                </div>

                {/* FILTERS */}

                <div className="card shadow-sm mb-4">
                    <div className="card-body">

                        <h5 className="fw-bold mb-3">
                            Filter Predictions
                        </h5>

                        <div className="row align-items-end">

                            <div className="col-md-5 mb-3">
                                <label className="form-label">
                                    Select Route
                                </label>

                                <select
                                    className="form-select"
                                    value={selectedRoute}
                                    onChange={(e) =>
                                        setSelectedRoute(e.target.value)
                                    }
                                >
                                    <option value="">
                                        All Routes
                                    </option>

                                    {routes.map((route, index) => (
                                        <option
                                            key={route.routeId ?? route.id ?? index}
                                            value={route.routeId ?? route.id}
                                        >
                                            Route {route.routeNumber ?? route.routeId ?? route.id}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="col-md-5 mb-3">
                                <label className="form-label">
                                    Search Stop
                                </label>

                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Enter stop name..."
                                    value={searchStop}
                                    onChange={(e) =>
                                        setSearchStop(e.target.value)
                                    }
                                />
                            </div>

                            <div className="col-md-2 mb-3">
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary w-100"
                                    onClick={resetFilters}
                                >
                                    Reset
                                </button>
                            </div>

                        </div>

                        <small className="text-muted">
                            Showing {filteredPredictions.length} of {totalPredictions} predictions.
                        </small>

                    </div>
                </div>

                {/* PREDICTIONS TABLE */}

                <div className="card shadow-sm prediction-table-card">

                    <div className="card-header bg-primary text-white py-3">
                        <h5 className="mb-0">
                            Latest Route Predictions
                        </h5>
                    </div>

                    <div className="card-body">

                        {loading ? (

                            <div className="text-center py-5">
                                <div className="spinner-border text-primary"></div>
                                <p className="mt-2">
                                    Loading predictions...
                                </p>
                            </div>

                        ) : filteredPredictions.length === 0 ? (

                            <div className="alert alert-info">
                                No predictions found for the selected filters.
                            </div>

                        ) : (

                            <div className="table-responsive">

                                <table className="table table-hover align-middle prediction-table">

                                    <thead>
                                        <tr>
                                            <th>Route</th>
                                            <th>Stop</th>
                                            <th>Estimated Delay</th>
                                            <th>Confidence</th>
                                            <th>Estimated Arrival</th>
                                            <th>Last Updated</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {filteredPredictions.map((prediction, index) => {

                                            const delay = getDelay(prediction);
                                            const status = getDelayStatus(delay);

                                            const confidence = getConfidence(
                                                prediction.confidenceScore
                                            );

                                            return (
                                                <tr
                                                    key={
                                                        prediction.predictionId ??
                                                        prediction.id ??
                                                        `${prediction.routeId}-${prediction.stopId}-${index}`
                                                    }
                                                >
                                                    <td className="fw-bold">
                                                        🚌 {getRouteName(prediction.routeId)}
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {prediction.stopName ?? "-"}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        <span className={`fw-bold ${status.color}`}>
                                                            {delay} min
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <div className="progress prediction-progress">
                                                            <div
                                                                className="progress-bar bg-info"
                                                                style={{
                                                                    width: `${confidence}%`
                                                                }}
                                                            />
                                                        </div>

                                                        <small>
                                                            {confidence.toFixed(1)}%
                                                        </small>
                                                    </td>

                                                    <td>
                                                        {formatDateTime(
                                                            prediction.estimatedArrival
                                                        )}
                                                    </td>

                                                    <td>
                                                        {formatDateTime(
                                                            prediction.updatedAt
                                                        )}
                                                    </td>

                                                    <td>
                                                        <span className={`badge ${status.badge}`}>
                                                            {status.label}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </div>
                </div>

                {/* FOOTER */}

                <div className="text-center text-muted mt-4 mb-3">
                    <small>
                        TransitPulse | Real-Time Transport Delay Monitoring
                    </small>
                </div>

            </div>
        </MainLayout>
    );
}

export default Predictions;
