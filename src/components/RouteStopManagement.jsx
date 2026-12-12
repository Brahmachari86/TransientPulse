import React, { useEffect, useState } from "react";
import api from "../services/api";

const RouteStopManagement = () => {

    const [routes, setRoutes] = useState([]);
    const [stops, setStops] = useState([]);
    const [routeStops, setRouteStops] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState({
        routeId: "",
        stopId: "",
        stopSequence: "",
        scheduledMinutesFromStart: ""
    });

    const getArray = (response) => {
        if (Array.isArray(response.data)) {
            return response.data;
        }

        return response.data?.data ?? [];
    };

    const fetchData = async () => {

        try {
            setLoading(true);
            setError("");

            const [routesResponse, stopsResponse] = await Promise.all([
                api.get("/routes"),
                api.get("/stops")
            ]);

            const routeList = getArray(routesResponse);
            const stopList = getArray(stopsResponse);

            setRoutes(routeList);
            setStops(stopList);

            const routeStopResponses = await Promise.all(
                routeList.map(route =>
                    api.get(`/route-stops/route/${route.id ?? route.routeId}`)
                )
            );

            const allRouteStops = routeStopResponses.flatMap(response =>
                getArray(response)
            );

            setRouteStops(allRouteStops);

        } catch (err) {

            console.error("Error fetching route stops:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load route-stop information."
            );

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const selectedRoute = routes.find(
        route => String(route.id ?? route.routeId) === String(form.routeId)
    );

    // Find a stop using its name
    const findStopByName = (stopName) => {

        if (!stopName) {
            return null;
        }

        return stops.find(
            stop =>
                stop.stopName?.trim().toLowerCase() ===
                stopName.trim().toLowerCase()
        );
    };

    // Get only valid intermediate stops for the selected route
    const getValidIntermediateStops = () => {

        if (!selectedRoute) {
            return [];
        }

        const sourceStop = findStopByName(selectedRoute.source);
        const destinationStop = findStopByName(selectedRoute.destination);

        if (!sourceStop || !destinationStop) {
            return [];
        }

        if (
            sourceStop.masterSequence == null ||
            destinationStop.masterSequence == null
        ) {
            return [];
        }

        const sourceSequence = Number(sourceStop.masterSequence);
        const destinationSequence = Number(destinationStop.masterSequence);

        if (sourceSequence === destinationSequence) {
            return [];
        }

        // Forward direction
        if (sourceSequence < destinationSequence) {

            return stops
                .filter(stop =>
                    Number(stop.masterSequence) > sourceSequence &&
                    Number(stop.masterSequence) < destinationSequence
                )
                .sort(
                    (a, b) =>
                        Number(a.masterSequence) - Number(b.masterSequence)
                );
        }

        // Reverse direction
        return stops
            .filter(stop =>
                Number(stop.masterSequence) < sourceSequence &&
                Number(stop.masterSequence) > destinationSequence
            )
            .sort(
                (a, b) =>
                    Number(b.masterSequence) - Number(a.masterSequence)
            );
    };

    const validIntermediateStops = getValidIntermediateStops();

    const handleChange = (e) => {

        const { name, value } = e.target;

        setForm(previous => {

            const updatedForm = {
                ...previous,
                [name]: value
            };

            // When route changes, clear the previously selected stop
            if (name === "routeId") {
                updatedForm.stopId = "";
                updatedForm.stopSequence = "";
                updatedForm.scheduledMinutesFromStart = "";
            }

            // When stop changes, assign the next sequence automatically
            if (name === "stopId" && value) {

                const currentRouteStops = routeStops.filter(
                    item => String(item.routeId) === String(previous.routeId)
                );

                if (editingId !== null) {
                    updatedForm.stopSequence = previous.stopSequence;
                } else {
                    updatedForm.stopSequence = currentRouteStops.length + 1;
                }
            }

            return updatedForm;
        });
    };

    const resetForm = () => {

        setForm({
            routeId: "",
            stopId: "",
            stopSequence: "",
            scheduledMinutesFromStart: ""
        });

        setEditingId(null);
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        const requestData = {
            routeId: Number(form.routeId),
            stopId: Number(form.stopId),
            stopSequence: Number(form.stopSequence),
            scheduledMinutesFromStart: Number(
                form.scheduledMinutesFromStart
            )
        };

        if (
            !requestData.routeId ||
            !requestData.stopId ||
            !Number.isInteger(requestData.stopSequence) ||
            requestData.stopSequence < 1 ||
            !Number.isInteger(requestData.scheduledMinutesFromStart) ||
            requestData.scheduledMinutesFromStart < 0
        ) {
            setError("Please enter valid route-stop details.");
            return;
        }

        // Frontend validation before sending to backend
        const selectedStop = stops.find(
            stop => String(stop.id) === String(form.stopId)
        );

        if (
            !selectedStop ||
            !validIntermediateStops.some(
                stop => String(stop.id) === String(selectedStop.id)
            )
        ) {
            setError("Please select a valid intermediate stop.");
            return;
        }

        try {

            if (editingId !== null) {

                await api.put(`/route-stops/${editingId}`, requestData);

                setSuccess("Route stop updated successfully.");

            } else {

                await api.post("/route-stops", requestData);

                setSuccess("Stop assigned to route successfully.");
            }

            resetForm();

            await fetchData();

        } catch (err) {

            console.error("Error saving route stop:", err);

            setError(
                err.response?.data?.message ||
                "Failed to save route stop. Check the selected route, stop and sequence."
            );
        }
    };

    const handleEdit = (routeStop) => {

        setEditingId(routeStop.id);

        setForm({
            routeId: String(routeStop.routeId ?? ""),
            stopId: String(routeStop.stopId ?? ""),
            stopSequence: routeStop.stopSequence ?? "",
            scheduledMinutesFromStart:
                routeStop.scheduledMinutesFromStart ?? ""
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    const handleDelete = async (id) => {

        if (!window.confirm(
            "Are you sure you want to remove this stop from the route?"
        )) {
            return;
        }

        try {

            await api.delete(`/route-stops/${id}`);

            setSuccess("Route stop deleted successfully.");

            await fetchData();

        } catch (err) {

            console.error("Error deleting route stop:", err);

            setError(
                err.response?.data?.message ||
                "Failed to delete route stop. It may be used by an existing schedule."
            );
        }
    };

    const getRouteName = (routeId) => {

        const route = routes.find(
            item => String(item.id ?? item.routeId) === String(routeId)
        );

        return route
            ? `${route.routeNumber} - ${route.routeName}`
            : routeId;
    };

    return (

        <div className="card shadow-sm border-0 mb-4">

            <div className="card-header bg-primary text-white py-3">

                <h5 className="mb-0">
                    Route-Stop Management
                </h5>

            </div>

            <div className="card-body">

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

                <h6 className="fw-bold mb-3">

                    {editingId !== null
                        ? "Edit Route Stop"
                        : "Assign Stop to Route"}

                </h6>

                <form onSubmit={handleSubmit}>

                    <div className="row">

                        <div className="col-md-6 mb-3">

                            <label className="form-label">
                                Select Route
                            </label>

                            <select
                                name="routeId"
                                className="form-select"
                                value={form.routeId}
                                onChange={handleChange}
                                required
                            >

                                <option value="">
                                    Choose Route
                                </option>

                                {routes.map(route => (

                                    <option
                                        key={route.id ?? route.routeId}
                                        value={route.id ?? route.routeId}
                                    >
                                        {route.routeNumber} - {route.routeName}
                                    </option>

                                ))}

                            </select>

                        </div>

                        <div className="col-md-6 mb-3">

                            <label className="form-label">
                                Select Intermediate Stop
                            </label>

                            <select
                                name="stopId"
                                className="form-select"
                                value={form.stopId}
                                onChange={handleChange}
                                required
                                disabled={!selectedRoute}
                            >

                                <option value="">
                                    Choose Intermediate Stop
                                </option>

                                {validIntermediateStops.map(stop => (

                                    <option
                                        key={stop.id}
                                        value={stop.id}
                                    >
                                        {stop.stopName}
                                    </option>

                                ))}

                            </select>

                            {selectedRoute && (

                                <small className="text-muted">

                                    {validIntermediateStops.length === 0
                                        ? "No intermediate stops available for this route."
                                        : `${validIntermediateStops.length} valid intermediate stop(s) available.`}

                                </small>

                            )}

                        </div>

                        <div className="col-md-6 mb-3">

                            <label className="form-label">
                                Stop Sequence
                            </label>

                            <input
                                type="number"
                                name="stopSequence"
                                className="form-control"
                                min="1"
                                placeholder="Automatically assigned"
                                value={form.stopSequence}
                                readOnly
                                required
                            />

                        </div>

                        <div className="col-md-6 mb-3">

                            <label className="form-label">
                                Scheduled Minutes From Start
                            </label>

                            <input
                                type="number"
                                name="scheduledMinutesFromStart"
                                className="form-control"
                                min="0"
                                placeholder="Example: 10"
                                value={form.scheduledMinutesFromStart}
                                onChange={handleChange}
                                required
                            />

                        </div>

                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary me-2"
                        disabled={!selectedRoute || validIntermediateStops.length === 0}
                    >

                        {editingId !== null
                            ? "Update Route Stop"
                            : "Assign Stop"}

                    </button>

                    {editingId !== null && (

                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={resetForm}
                        >
                            Cancel
                        </button>

                    )}

                </form>

                <hr className="my-4" />

                <div className="d-flex justify-content-between align-items-center mb-3">

                    <h6 className="fw-bold mb-0">
                        Existing Route Stops
                    </h6>

                    <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={fetchData}
                    >
                        Refresh
                    </button>

                </div>

                {loading ? (

                    <div className="text-center py-3">

                        <div className="spinner-border text-primary"></div>

                        <p className="mt-2">
                            Loading route stops...
                        </p>

                    </div>

                ) : (

                    <div className="table-responsive">

                        <table className="table table-bordered table-hover align-middle">

                            <thead className="table-light">

                                <tr>
                                    <th>ID</th>
                                    <th>Route</th>
                                    <th>Stop</th>
                                    <th>Sequence</th>
                                    <th>Minutes From Start</th>
                                    <th>Actions</th>
                                </tr>

                            </thead>

                            <tbody>

                                {routeStops.length === 0 ? (

                                    <tr>

                                        <td colSpan="6" className="text-center">
                                            No route stops found.
                                        </td>

                                    </tr>

                                ) : (

                                    routeStops.map(item => (

                                        <tr key={item.id}>

                                            <td>{item.id}</td>

                                            <td>
                                                {item.routeNumber
                                                    ? item.routeNumber
                                                    : getRouteName(item.routeId)}
                                            </td>

                                            <td>{item.stopName}</td>

                                            <td>{item.stopSequence}</td>

                                            <td>
                                                {item.scheduledMinutesFromStart} min
                                            </td>

                                            <td>

                                                <button
                                                    className="btn btn-sm btn-warning me-2 mb-1"
                                                    onClick={() => handleEdit(item)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="btn btn-sm btn-danger mb-1"
                                                    onClick={() => handleDelete(item.id)}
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

                )}

            </div>

        </div>

    );
};

export default RouteStopManagement;