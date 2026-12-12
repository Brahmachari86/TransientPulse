import { useEffect, useState } from "react";
import api from "../services/api";
import MainLayout from "../components/MainLayout";

function Recommendations() {
    const [routes, setRoutes] = useState([]);
    const [stops, setStops] = useState([]);
    const [predictions, setPredictions] = useState([]);

    const [selectedRoute, setSelectedRoute] = useState("");
    const [selectedStop, setSelectedStop] = useState("");

    const [recommendation, setRecommendation] = useState("");
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [error, setError] = useState("");

    // Get only predictions updated within the last 60 minutes
    const recentPredictions = predictions.filter((prediction) => {
        const updatedAt =
            prediction.updatedAt ??
            prediction.lastUpdated ??
            prediction.createdAt;

        if (!updatedAt) return false;

        const updatedTime = new Date(updatedAt).getTime();
        const currentTime = new Date().getTime();

        const difference = currentTime - updatedTime;

        return difference >= 0 && difference <= 60 * 60 * 1000;
    });

    // Load routes and predictions
    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const [routeResponse, predictionResponse] =
                    await Promise.all([
                        api.get("/routes"),
                        api.get("/predictions")
                    ]);

                const routeData =
                    routeResponse.data?.data ?? routeResponse.data;

                const predictionData =
                    predictionResponse.data?.data ??
                    predictionResponse.data;

                setRoutes(
                    Array.isArray(routeData) ? routeData : []
                );

                setPredictions(
                    Array.isArray(predictionData)
                        ? predictionData
                        : []
                );

            } catch (err) {
                console.error("Initial loading error:", err);
                setError("Unable to load routes or predictions.");
            } finally {
                setInitialLoading(false);
            }
        };

        fetchInitialData();
    }, []);

    // Load stops belonging to selected route
    useEffect(() => {
        if (!selectedRoute) {
            setStops([]);
            setSelectedStop("");
            setRecommendation("");
            return;
        }

        const fetchStops = async () => {
            try {
                setStops([]);
                setSelectedStop("");
                setRecommendation("");
                setError("");

                const response = await api.get(
                    `/route-stops/route/${selectedRoute}`
                );

                const routeStops = Array.isArray(response.data)
                    ? response.data
                    : Array.isArray(response.data?.data)
                        ? response.data.data
                        : [];

                const formattedStops = routeStops.map((item) => ({
                    stopId: item.stopId,
                    stopName: item.stopName
                }));

                setStops(formattedStops);

            } catch (err) {
                console.error("Stops loading error:", err);
                setError("Unable to load stops for this route.");
            }
        };

        fetchStops();

    }, [selectedRoute]);

    // Helper functions
    const getRouteNumber = (prediction) => {
        return (
            prediction.routeNumber ??
            prediction.route?.routeNumber ??
            prediction.routeId ??
            "-"
        );
    };

    const getStopName = (prediction) => {
        return (
            prediction.stopName ??
            prediction.stop?.stopName ??
            "-"
        );
    };

    const getDelay = (prediction) => {
        return Number(
            prediction.estimatedDelayMinutes ??
            prediction.delayMinutes ??
            0
        );
    };

    const getConfidence = (prediction) => {
        const confidence =
            prediction.confidenceScore ??
            prediction.confidence;

        return confidence != null
            ? `${confidence}%`
            : "-";
    };

    const formatDate = (dateValue) => {
        if (!dateValue) return "-";

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) return "-";

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    };

    const getStatus = (delay) => {
        if (delay >= 30) {
            return {
                label: "High Delay",
                badge: "bg-danger"
            };
        }

        if (delay >= 10) {
            return {
                label: "Moderate Delay",
                badge: "bg-warning text-dark"
            };
        }

        return {
            label: "On Time",
            badge: "bg-success"
        };
    };

    // Get recommendation
    const getRecommendation = async (event) => {
        event.preventDefault();

        if (!selectedRoute || !selectedStop) {
            setError("Please select both a route and a stop.");
            return;
        }

        try {
            setLoading(true);
            setError("");
            setRecommendation("");

            const response = await api.get(
                `/recommendations/route/${selectedRoute}/stop/${selectedStop}`
            );

            const result = response.data?.data ?? response.data;

            setRecommendation(
                typeof result === "string"
                    ? result
                    : JSON.stringify(result)
            );

        } catch (err) {
            console.error("Recommendation error:", err);

            const message =
                err.response?.data?.message ??
                (typeof err.response?.data === "string"
                    ? err.response.data
                    : "No recent prediction is available for the selected route and stop.");

            setError(message);

        } finally {
            setLoading(false);
        }
    };

    return (
        <MainLayout>
            <div className="container-fluid">

                {/* Page Heading */}
                <div className="mb-4">
                    <h2 className="fw-bold">
                        Route Recommendations
                    </h2>

                    <p className="text-muted">
                        Find the best available transport route based
                        on predictions updated within the last 60 minutes.
                    </p>
                </div>

                {/* Recommendation Selection */}
                <div className="card shadow-sm mb-4">

                    <div className="card-header bg-primary text-white">
                        <h5 className="mb-0">
                            Find the Best Route
                        </h5>
                    </div>

                    <div className="card-body">

                        {initialLoading ? (
                            <p>Loading routes...</p>
                        ) : (
                            <form onSubmit={getRecommendation}>
                                <div className="row">

                                    <div className="col-md-5 mb-3">
                                        <label className="form-label fw-bold">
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
                                                Choose a route
                                            </option>

                                            {routes.map((route) => (
                                                <option
                                                    key={route.routeId ?? route.id}
                                                    value={route.routeId ?? route.id}
                                                >
                                                    Route {route.routeNumber}
                                                    {route.routeName
                                                        ? ` - ${route.routeName}`
                                                        : ""}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="col-md-5 mb-3">
                                        <label className="form-label fw-bold">
                                            Select Stop
                                        </label>

                                        <select
                                            className="form-select"
                                            value={selectedStop}
                                            onChange={(e) =>
                                                setSelectedStop(e.target.value)
                                            }
                                            disabled={!selectedRoute}
                                        >
                                            <option value="">
                                                Choose a stop
                                            </option>

                                            {stops.map((stop) => (
                                                <option
                                                    key={stop.stopId}
                                                    value={stop.stopId}
                                                >
                                                    {stop.stopName}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="col-md-2 d-flex align-items-end mb-3">
                                        <button
                                            type="submit"
                                            className="btn btn-primary w-100"
                                            disabled={
                                                loading ||
                                                !selectedRoute ||
                                                !selectedStop
                                            }
                                        >
                                            {loading
                                                ? "Checking..."
                                                : "Recommend"}
                                        </button>
                                    </div>

                                </div>
                            </form>
                        )}

                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="alert alert-danger">
                        {error}
                    </div>
                )}

                {/* Recommendation Result */}
                {recommendation && (
                    <div className="card shadow-sm border-success mb-4">

                        <div className="card-header bg-success text-white">
                            <h5 className="mb-0">
                                ⭐ Your Route Recommendation
                            </h5>
                        </div>

                        <div className="card-body">
                            <p className="fs-5 mb-0">
                                {recommendation}
                            </p>
                        </div>

                    </div>
                )}

                {/* Latest Route Predictions */}
                <div className="card shadow-sm mb-4">

                    <div className="card-header bg-info text-dark py-3">
                        <h5 className="mb-0">
                            📊 Latest Route Predictions
                        </h5>
                    </div>

                    <div className="card-body">

                        <div className="d-flex justify-content-between mb-3">
                            <span className="text-muted">
                                Predictions updated within the last 60 minutes
                            </span>

                            <span className="badge bg-primary">
                                {recentPredictions.length} Recent Predictions
                            </span>
                        </div>

                        <div className="table-responsive">

                            <table className="table table-hover table-bordered align-middle">

                                <thead className="table-light">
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

                                    {recentPredictions.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="7"
                                                className="text-center text-muted py-4"
                                            >
                                                No predictions updated within
                                                the last 60 minutes.
                                            </td>
                                        </tr>
                                    ) : (
                                        recentPredictions
                                            .filter((prediction) => {
                                                if (!selectedRoute) return true;

                                                const routeId =
                                                    prediction.routeId ??
                                                    prediction.route?.id;

                                                return String(routeId) ===
                                                    String(selectedRoute);
                                            })
                                            .map((prediction, index) => {
                                                const delay = getDelay(prediction);
                                                const status = getStatus(delay);

                                                return (
                                                    <tr
                                                        key={
                                                            prediction.id ??
                                                            prediction.predictionId ??
                                                            index
                                                        }
                                                    >
                                                        <td>
                                                            Route {getRouteNumber(prediction)}
                                                        </td>

                                                        <td>
                                                            {getStopName(prediction)}
                                                        </td>

                                                        <td>
                                                            <span className={`badge ${
                                                                delay >= 30
                                                                    ? "bg-danger"
                                                                    : delay >= 10
                                                                        ? "bg-warning text-dark"
                                                                        : "bg-success"
                                                            }`}>
                                                                {delay} min
                                                            </span>
                                                        </td>

                                                        <td>
                                                            {getConfidence(prediction)}
                                                        </td>

                                                        <td>
                                                            {formatDate(
                                                                prediction.estimatedArrival
                                                            )}
                                                        </td>

                                                        <td>
                                                            {formatDate(
                                                                prediction.updatedAt ??
                                                                prediction.lastUpdated ??
                                                                prediction.createdAt
                                                            )}
                                                        </td>

                                                        <td>
                                                            <span className={`badge ${status.badge}`}>
                                                                {status.label}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                    )}

                                    {recentPredictions.length > 0 &&
                                        selectedRoute &&
                                        recentPredictions.filter((prediction) => {
                                            const routeId =
                                                prediction.routeId ??
                                                prediction.route?.id;

                                            return String(routeId) ===
                                                String(selectedRoute);
                                        }).length === 0 && (
                                            <tr>
                                                <td
                                                    colSpan="7"
                                                    className="text-center text-muted py-4"
                                                >
                                                    No recent predictions available
                                                    for this route.
                                                </td>
                                            </tr>
                                        )}

                                </tbody>

                            </table>

                        </div>
                    </div>
                </div>

                {/* Information Cards */}
                <div className="row mt-4">

                    <div className="col-md-4 mb-3">
                        <div className="card shadow-sm h-100">
                            <div className="card-body text-center">
                                <h2>🚌</h2>
                                <h5>Route Comparison</h5>
                                <p className="text-muted">
                                    Compare available routes passing
                                    through your selected stop.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="col-md-4 mb-3">
                        <div className="card shadow-sm h-100">
                            <div className="card-body text-center">
                                <h2>⏱️</h2>
                                <h5>Delay Analysis</h5>
                                <p className="text-muted">
                                    Recommendations use predictions
                                    updated within the last 60 minutes.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="col-md-4 mb-3">
                        <div className="card shadow-sm h-100">
                            <div className="card-body text-center">
                                <h2>⭐</h2>
                                <h5>Best Route</h5>
                                <p className="text-muted">
                                    Find the route with the lowest
                                    recent predicted delay.
                                </p>
                            </div>
                        </div>
                    </div>

                </div>

            </div>
        </MainLayout>
    );
}

export default Recommendations;