import { useEffect, useState } from "react";
import api from "../services/api";
import MainLayout from "../components/MainLayout";

function RoutesPage() {
    const [routes, setRoutes] = useState([]);
    const [routeStops, setRouteStops] = useState({});
    const [search, setSearch] = useState("");
    const [selectedRoute, setSelectedRoute] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const extractArray = (response) => {
        const result = response.data;
        const data = result?.data ?? result;
        return Array.isArray(data) ? data : [];
    };

    useEffect(() => {
        const fetchRoutes = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get("/routes");
                const routeData = extractArray(response);

                setRoutes(routeData);

                const stopResults = await Promise.allSettled(
                    routeData.map((route) => {
                        const routeId = route.routeId ?? route.id;
                        return api.get(`/route-stops/route/${routeId}`);
                    })
                );

                const stopsMap = {};

                stopResults.forEach((result, index) => {
                    const routeId =
                        routeData[index].routeId ?? routeData[index].id;

                    if (result.status === "fulfilled") {
                        stopsMap[routeId] = extractArray(result.value);
                    } else {
                        console.error(
                            `Stops loading failed for route ${routeId}:`,
                            result.reason
                        );
                        stopsMap[routeId] = [];
                    }
                });

                setRouteStops(stopsMap);

            } catch (err) {
                console.error("Routes API error:", err);

                setError(
                    err.response?.data?.message ||
                    "Unable to load transport routes."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchRoutes();
    }, []);

    const filteredRoutes = routes.filter((route) => {
        const searchText = search.toLowerCase();

        return (
            String(route.routeNumber ?? "").toLowerCase().includes(searchText) ||
            String(route.routeName ?? "").toLowerCase().includes(searchText) ||
            String(route.source ?? route.startLocation ?? "").toLowerCase().includes(searchText) ||
            String(route.destination ?? route.endLocation ?? "").toLowerCase().includes(searchText) ||
            String(route.transportType ?? "").toLowerCase().includes(searchText)
        );
    });

    return (
        <MainLayout>
            <div className="routes-page">

                {/* PAGE HEADER */}

                <div className="routes-header">
                    <div>
                        <span className="routes-eyebrow">
                            TRANSITPULSE NETWORK
                        </span>

                        <h2>Explore Transport Routes</h2>

                        <p>
                            Find your route, explore stops and plan your journey.
                        </p>
                    </div>

                    <div className="routes-total">
                        <span>Available Routes</span>
                        <strong>{routes.length}</strong>
                    </div>
                </div>

                {/* SEARCH */}

                <div className="routes-search-card">
                    <div className="routes-search-icon">🔍</div>

                    <input
                        type="text"
                        placeholder="Search by route number, name, source or destination..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    {search && (
                        <button
                            className="routes-clear-button"
                            onClick={() => setSearch("")}
                        >
                            Clear
                        </button>
                    )}
                </div>

                {/* RESULTS COUNT */}

                {!loading && !error && (
                    <div className="routes-results-label">
                        Showing <strong>{filteredRoutes.length}</strong> of{" "}
                        <strong>{routes.length}</strong> routes
                    </div>
                )}

                {/* LOADING */}

                {loading && (
                    <div className="routes-message">
                        <div className="spinner-border text-primary"></div>
                        <p>Loading transport routes...</p>
                    </div>
                )}

                {/* ERROR */}

                {error && (
                    <div className="alert alert-danger">
                        {error}
                    </div>
                )}

                {/* ROUTE CARDS */}

                {!loading && !error && (
                    <>
                        {filteredRoutes.length === 0 ? (
                            <div className="routes-empty">
                                <div>🚌</div>
                                <h5>No routes found</h5>
                                <p>Try searching with another route number or location.</p>
                            </div>
                        ) : (
                            <div className="routes-grid">

                                {filteredRoutes.map((route, index) => {
                                    const routeId = route.routeId ?? route.id;
                                    const stops = routeStops[routeId] ?? [];
                                    const isSelected = selectedRoute === routeId;

                                    const source =
                                        route.source ?? route.startLocation ?? "Not available";

                                    const destination =
                                        route.destination ?? route.endLocation ?? "Not available";

                                    const transportType =
                                        route.transportType ?? "Transport";

                                    return (
                                        <div className="route-card" key={routeId ?? index}>

                                            {/* CARD HEADER */}

                                            <div className="route-card-header">
                                                <div className="route-number-icon">
                                                    🚌
                                                </div>

                                                <div>
                                                    <span>ROUTE NUMBER</span>
                                                    <h5>{route.routeNumber ?? routeId}</h5>
                                                </div>

                                                <span className="route-type-badge">
                                                    {transportType}
                                                </span>
                                            </div>

                                            {/* JOURNEY DETAILS */}

                                            <div className="route-journey">

                                                <div className="route-location">
                                                    <span className="location-dot source-dot"></span>

                                                    <div>
                                                        <small>STARTING POINT</small>
                                                        <h6>{source}</h6>
                                                    </div>
                                                </div>

                                                <div className="route-journey-line">
                                                    <span>↓</span>
                                                </div>

                                                <div className="route-location">
                                                    <span className="location-dot destination-dot"></span>

                                                    <div>
                                                        <small>DESTINATION</small>
                                                        <h6>{destination}</h6>
                                                    </div>
                                                </div>

                                            </div>

                                            {/* CARD FOOTER */}

                                            <div className="route-card-footer">
                                                <div className="route-stop-count">
                                                    <span>📍</span>
                                                    <strong>{stops.length}</strong>
                                                    <small>Stops</small>
                                                </div>

                                                <button
                                                    className={`route-view-button ${isSelected ? "expanded" : ""}`}
                                                    onClick={() =>
                                                        setSelectedRoute(
                                                            isSelected ? null : routeId
                                                        )
                                                    }
                                                >
                                                    {isSelected
                                                        ? "Hide Stops ↑"
                                                        : "View Stops →"}
                                                </button>
                                            </div>

                                            {/* ROUTE STOPS */}

                                            {isSelected && (
                                                <div className="route-stops-panel">

                                                    <h6>Journey Stops</h6>

                                                    {stops.length === 0 ? (
                                                        <p className="text-muted">
                                                            No stops available for this route.
                                                        </p>
                                                    ) : (
                                                        <div className="route-timeline">

                                                            {stops
                                                                .slice()
                                                                .sort(
                                                                    (a, b) =>
                                                                        (a.stopSequence ?? 0) -
                                                                        (b.stopSequence ?? 0)
                                                                )
                                                                .map((item, stopIndex) => (
                                                                    <div
                                                                        className="route-timeline-item"
                                                                        key={
                                                                            item.id ??
                                                                            item.routeStopId ??
                                                                            item.stopId ??
                                                                            stopIndex
                                                                        }
                                                                    >
                                                                        <span className="timeline-dot"></span>

                                                                        <div className="timeline-content">
                                                                            <strong>
                                                                                {item.stopName ??
                                                                                    item.stop?.stopName ??
                                                                                    `Stop ${item.stopId ?? stopIndex + 1}`}
                                                                            </strong>

                                                                            <small>
                                                                                Stop {item.stopSequence ?? stopIndex + 1}
                                                                                {" · "}
                                                                                {item.scheduledMinutesFromStart ?? 0} min from start
                                                                            </small>
                                                                        </div>
                                                                    </div>
                                                                ))}

                                                        </div>
                                                    )}

                                                </div>
                                            )}

                                        </div>
                                    );
                                })}

                            </div>
                        )}
                    </>
                )}

            </div>
        </MainLayout>
    );
}

export default RoutesPage;