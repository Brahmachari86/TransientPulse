import React, { useEffect, useState } from "react";
import api from "../services/api";

const ScheduleManagement = () => {
    const [schedules, setSchedules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState({
        routeStopId: "",
        scheduledArrival: "",
        dayType: "WEEKDAY"
    });

    const getArray = (response) => {
        if (Array.isArray(response.data)) {
            return response.data;
        }

        return response.data?.data ?? [];
    };

    // Fetch all schedules
    const fetchSchedules = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/schedules");

            setSchedules(getArray(response));

        } catch (err) {
            console.error("Error fetching schedules:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load schedules."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSchedules();
    }, []);

    // Handle form changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Reset form
    const resetForm = () => {
        setForm({
            routeStopId: "",
            scheduledArrival: "",
            dayType: "WEEKDAY"
        });

        setEditingId(null);
    };

    // Add or update schedule
    const handleSubmit = async (e) => {
        e.preventDefault();

        const requestData = {
            routeStopId: Number(form.routeStopId),
            scheduledArrival: form.scheduledArrival,
            dayType: form.dayType
        };

        if (
            !Number.isInteger(requestData.routeStopId) ||
            requestData.routeStopId <= 0
        ) {
            setError("Please enter a valid Route Stop ID.");
            return;
        }

        try {
            if (editingId !== null) {
                await api.put(
                    `/schedules/${editingId}`,
                    requestData
                );

                setSuccess("Schedule updated successfully.");
            } else {
                await api.post("/schedules", requestData);

                setSuccess("Schedule added successfully.");
            }

            resetForm();
            fetchSchedules();

        } catch (err) {
            console.error("Error saving schedule:", err);

            setError(
                err.response?.data?.message ||
                "Failed to save schedule. Check the Route Stop ID and schedule details."
            );
        }
    };

    // Edit schedule
    const handleEdit = (schedule) => {
        setEditingId(schedule.id);

        setForm({
            routeStopId: schedule.routeStopId ?? "",
            scheduledArrival: schedule.scheduledArrival?.substring(0, 5) ?? "",
            dayType: schedule.dayType ?? "WEEKDAY"
        });

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };

    // Delete schedule
    const handleDelete = async (scheduleId) => {
        if (!window.confirm("Are you sure you want to delete this schedule?")) {
            return;
        }

        try {
            await api.delete(`/schedules/${scheduleId}`);

            setSuccess("Schedule deleted successfully.");
            fetchSchedules();

        } catch (err) {
            console.error("Error deleting schedule:", err);

            setError(
                err.response?.data?.message ||
                "Failed to delete schedule."
            );
        }
    };

    return (
        <div className="card shadow-sm border-0 mb-4">

            <div className="card-header bg-warning text-dark py-3">
                <h5 className="mb-0">Schedule Management</h5>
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

                {/* SCHEDULE FORM */}

                <h6 className="fw-bold mb-3">
                    {editingId !== null ? "Edit Schedule" : "Add New Schedule"}
                </h6>

                <form onSubmit={handleSubmit}>

                    <div className="row">

                        <div className="col-md-4 mb-3">
                            <label className="form-label">
                                Route Stop ID
                            </label>

                            <input
                                type="number"
                                name="routeStopId"
                                className="form-control"
                                min="1"
                                value={form.routeStopId}
                                onChange={handleChange}
                                required
                            />

                            <small className="text-muted">
                                Enter an existing RouteStop ID.
                            </small>
                        </div>

                        <div className="col-md-4 mb-3">
                            <label className="form-label">
                                Scheduled Arrival
                            </label>

                            <input
                                type="time"
                                name="scheduledArrival"
                                className="form-control"
                                value={form.scheduledArrival}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="col-md-4 mb-3">
                            <label className="form-label">
                                Day Type
                            </label>

                            <select
                                name="dayType"
                                className="form-select"
                                value={form.dayType}
                                onChange={handleChange}
                                required
                            >
                                <option value="WEEKDAY">WEEKDAY</option>
                                <option value="SATURDAY">SATURDAY</option>
                                <option value="SUNDAY">SUNDAY</option>
                                <option value="HOLIDAY">HOLIDAY</option>
                            </select>
                        </div>

                    </div>

                    <button
                        type="submit"
                        className="btn btn-warning me-2"
                    >
                        {editingId !== null
                            ? "Update Schedule"
                            : "Add Schedule"}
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

                {/* SCHEDULE TABLE */}

                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="fw-bold mb-0">
                        Existing Schedules
                    </h6>

                    <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={fetchSchedules}
                    >
                        Refresh
                    </button>
                </div>

                {loading ? (
                    <div className="text-center py-3">
                        <div className="spinner-border text-primary"></div>
                        <p className="mt-2">Loading schedules...</p>
                    </div>
                ) : (
                    <div className="table-responsive">

                        <table className="table table-bordered table-hover align-middle">

                            <thead className="table-light">
                                <tr>
                                    <th>ID</th>
                                    <th>Route Number</th>
                                    <th>Stop Name</th>
                                    <th>Route Stop ID</th>
                                    <th>Arrival Time</th>
                                    <th>Day Type</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {schedules.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="text-center">
                                            No schedules found.
                                        </td>
                                    </tr>
                                ) : (
                                    schedules.map((schedule) => (
                                        <tr key={schedule.id}>

                                            <td>{schedule.id}</td>

                                            <td>{schedule.routeNumber ?? "-"}</td>

                                            <td>{schedule.stopName ?? "-"}</td>

                                            <td>{schedule.routeStopId}</td>

                                            <td>{schedule.scheduledArrival}</td>

                                            <td>
                                                <span className="badge bg-info text-dark">
                                                    {schedule.dayType}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    className="btn btn-sm btn-warning me-2 mb-1"
                                                    onClick={() => handleEdit(schedule)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="btn btn-sm btn-danger mb-1"
                                                    onClick={() => handleDelete(schedule.id)}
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

export default ScheduleManagement;