import { useEffect, useState } from "react";
import MainLayout from "../components/MainLayout";
import api from "../services/api";

function extractData(data) {
    let result = data;

    while (
        result &&
        typeof result === "object" &&
        !Array.isArray(result) &&
        result.data !== undefined
    ) {
        result = result.data;
    }

    return result;
}

function getErrorMessage(error) {
    return (
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.response?.data ||
        error.message ||
        "Something went wrong."
    );
}

function Reports() {
    const [routes, setRoutes] = useState([]);
    const [stops, setStops] = useState([]);
    const [reports, setReports] = useState([]);
    const [voteSummaries, setVoteSummaries] = useState({});

    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [votingReportId, setVotingReportId] = useState(null);

    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const [formData, setFormData] = useState({
        routeId: "",
        stopId: "",
        reportType: "DELAY",
        reportedDelayMinutes: 0
    });

    const [filters, setFilters] = useState({
        routeId: "",
        stopId: ""
    });

    // Extract array from API response
    const getArray = (response) => {
        const data = extractData(response.data);
        return Array.isArray(data) ? data : [];
    };

    // Load routes and reports
    const fetchData = async () => {
        setLoading(true);

        try {
            const [routeResponse, reportResponse] =
                await Promise.all([
                    api.get("/routes"),
                    api.get("/reports")
                ]);

            setRoutes(getArray(routeResponse));

            const reportList = getArray(reportResponse);

            setReports(reportList);

            // Load vote summaries
            const summaries = {};

            await Promise.all(
                reportList.map(async (report) => {
                    try {
                        const response = await api.get(
                            `/votes/report/${report.id}`
                        );

                        summaries[report.id] =
                            extractData(response.data);

                    } catch (error) {
                        console.error(
                            `Unable to load votes for report ${report.id}`,
                            error
                        );
                    }
                })
            );

            setVoteSummaries(summaries);

        } catch (error) {
            console.error("Error loading reports:", error);
            setErrorMessage(getErrorMessage(error));

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Load valid stops whenever route changes
    useEffect(() => {
        const loadStops = async () => {
            if (!formData.routeId) {
                setStops([]);
                return;
            }

            try {
                const response = await api.get(
                    `/route-stops/route/${formData.routeId}`
                );

                setStops(getArray(response));

            } catch (error) {
                console.error("Error loading route stops:", error);
                setStops([]);
            }
        };

        loadStops();
    }, [formData.routeId]);

    // Form input handler
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
            ...(name === "routeId" ? { stopId: "" } : {})
        }));
    };

    // Submit commuter report
    const handleSubmit = async (event) => {
        event.preventDefault();

        setSuccessMessage("");
        setErrorMessage("");

        if (!formData.routeId || !formData.stopId) {
            setErrorMessage("Please select a route and stop.");
            return;
        }

        const delay = Number(formData.reportedDelayMinutes);

        if (!Number.isInteger(delay) || delay < 0) {
            setErrorMessage(
                "Delay must be a non-negative whole number."
            );
            return;
        }

        setSubmitting(true);

        try {
            // Submit only the commuter report.
            // Backend automatically generates the prediction.
            await api.post("/reports", {
                routeId: Number(formData.routeId),
                stopId: Number(formData.stopId),
                reportType: formData.reportType,
                reportedDelayMinutes: delay
            });

            setSuccessMessage(
                "Commuter report submitted successfully. The backend is processing the prediction."
            );

            setFormData((previous) => ({
                ...previous,
                stopId: "",
                reportType: "DELAY",
                reportedDelayMinutes: 0
            }));

            await fetchData();

        } catch (error) {
            console.error("Report submission failed:", error);

            setErrorMessage(
                "Unable to submit commuter report: " +
                getErrorMessage(error)
            );

        } finally {
            setSubmitting(false);
        }
    };

    // Confirm or dispute a report
    const handleVote = async (reportId, voteType) => {
        setSuccessMessage("");
        setErrorMessage("");

        setVotingReportId(reportId);

        try {
            await api.post("/votes", {
                reportId: Number(reportId),
                voteType: voteType
            });

            setSuccessMessage(
                `Your ${voteType.toLowerCase()} vote was submitted successfully.`
            );

            // Refresh vote counts
            const response = await api.get(
                `/votes/report/${reportId}`
            );

            setVoteSummaries((previous) => ({
                ...previous,
                [reportId]: extractData(response.data)
            }));

        } catch (error) {
            console.error("Voting failed:", error);

            setErrorMessage(
                "Unable to submit vote: " +
                getErrorMessage(error)
            );

        } finally {
            setVotingReportId(null);
        }
    };

    // Filter reports
    const filteredReports = reports.filter((report) => {
        const routeMatches =
            !filters.routeId ||
            String(report.routeId) === String(filters.routeId);

        const stopMatches =
            !filters.stopId ||
            String(report.stopId) === String(filters.stopId);

        return routeMatches && stopMatches;
    });

    // Route name
    const getRouteName = (routeId) => {
        const route = routes.find(
            (item) => String(item.id) === String(routeId)
        );

        return route
            ? `${route.routeNumber} - ${route.routeName}`
            : "Unknown Route";
    };

    // Vote count helpers
    const getVoteCount = (summary, type) => {
        if (!summary) return 0;

        if (type === "CONFIRM") {
            return (
                summary.confirmCount ??
                summary.confirmVotes ??
                summary.confirm ??
                0
            );
        }

        return (
            summary.disputeCount ??
            summary.disputeVotes ??
            summary.dispute ??
            0
        );
    };

    return (
        <MainLayout>
            <div className="container-fluid py-4">

                <h2 className="mb-4">
                    Commuter Reports
                </h2>

                {/* Success message */}
                {successMessage && (
                    <div className="alert alert-success">
                        {successMessage}
                    </div>
                )}

                {/* Error message */}
                {errorMessage && (
                    <div className="alert alert-danger">
                        {errorMessage}
                    </div>
                )}

                {/* Submit Report */}
                <div className="card shadow-sm mb-4">

                    <div className="card-header bg-primary text-white">
                        <h5 className="mb-0">
                            Submit Commuter Report
                        </h5>
                    </div>

                    <div className="card-body">

                        <form onSubmit={handleSubmit}>

                            <div className="row">

                                {/* Route */}
                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Select Route
                                    </label>

                                    <select
                                        className="form-select"
                                        name="routeId"
                                        value={formData.routeId}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">
                                            Choose a route
                                        </option>

                                        {routes.map((route) => (
                                            <option
                                                key={route.id}
                                                value={route.id}
                                            >
                                                {route.routeNumber} - {route.routeName}
                                            </option>
                                        ))}
                                    </select>

                                </div>

                                {/* Stop */}
                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Select Stop
                                    </label>

                                    <select
                                        className="form-select"
                                        name="stopId"
                                        value={formData.stopId}
                                        onChange={handleChange}
                                        required
                                        disabled={!formData.routeId}
                                    >
                                        <option value="">
                                            Choose a stop
                                        </option>

                                        {stops.map((item) => {
                                            const stop = item.stop || item;

                                            const stopId =
                                                item.stopId ?? stop.id;

                                            const stopName =
                                                item.stopName ??
                                                stop.stopName;

                                            return (
                                                <option
                                                    key={stopId}
                                                    value={stopId}
                                                >
                                                    {stopName}
                                                </option>
                                            );
                                        })}
                                    </select>

                                </div>

                                {/* Report Type */}
                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Report Type
                                    </label>

                                    <select
                                        className="form-select"
                                        name="reportType"
                                        value={formData.reportType}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="BUS_CROWDED">
                                            Bus Crowded
                                        </option>

                                        <option value="DELAY">
                                            Delay
                                        </option>

                                        <option value="TRAFFIC">
                                            Traffic
                                        </option>

                                        <option value="BREAKDOWN">
                                            Breakdown
                                        </option>

                                        <option value="CANCELLATION">
                                            Cancellation
                                        </option>

                                        <option value="CROWDING">
                                            Crowding
                                        </option>

                                        <option value="OTHER">
                                            Other
                                        </option>

                                    </select>

                                </div>

                                {/* Delay */}
                                <div className="col-md-6 mb-3">

                                    <label className="form-label">
                                        Delay (Minutes)
                                    </label>

                                    <input
                                        type="number"
                                        className="form-control"
                                        name="reportedDelayMinutes"
                                        value={formData.reportedDelayMinutes}
                                        onChange={handleChange}
                                        min="0"
                                        step="1"
                                        required
                                    />

                                </div>

                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={submitting}
                            >
                                {submitting
                                    ? "Submitting..."
                                    : "Submit Report"}
                            </button>

                        </form>

                    </div>
                </div>

                {/* Recent Reports */}
                <div className="card shadow-sm">

                    <div className="card-header bg-dark text-white d-flex justify-content-between align-items-center">

                        <h5 className="mb-0">
                            Recent Commuter Reports
                        </h5>

                        <button
                            className="btn btn-light btn-sm"
                            onClick={fetchData}
                            disabled={loading}
                        >
                            Refresh
                        </button>

                    </div>

                    <div className="card-body">

                        {/* Filters */}
                        <div className="row mb-4">

                            <div className="col-md-5 mb-2">

                                <label className="form-label">
                                    Filter by Route
                                </label>

                                <select
                                    className="form-select"
                                    value={filters.routeId}
                                    onChange={(event) =>
                                        setFilters({
                                            routeId: event.target.value,
                                            stopId: ""
                                        })
                                    }
                                >
                                    <option value="">
                                        All Routes
                                    </option>

                                    {routes.map((route) => (
                                        <option
                                            key={route.id}
                                            value={route.id}
                                        >
                                            {route.routeNumber} - {route.routeName}
                                        </option>
                                    ))}
                                </select>

                            </div>

                            <div className="col-md-5 mb-2">

                                <label className="form-label">
                                    Filter by Stop ID
                                </label>

                                <input
                                    type="number"
                                    className="form-control"
                                    placeholder="Enter Stop ID"
                                    value={filters.stopId}
                                    onChange={(event) =>
                                        setFilters((previous) => ({
                                            ...previous,
                                            stopId: event.target.value
                                        }))
                                    }
                                />

                            </div>

                            <div className="col-md-2 d-flex align-items-end mb-2">

                                <button
                                    className="btn btn-secondary w-100"
                                    onClick={() =>
                                        setFilters({
                                            routeId: "",
                                            stopId: ""
                                        })
                                    }
                                >
                                    Clear
                                </button>

                            </div>

                        </div>

                        {loading ? (
                            <p className="text-center">
                                Loading reports...
                            </p>
                        ) : filteredReports.length === 0 ? (
                            <div className="alert alert-info">
                                No commuter reports found.
                            </div>
                        ) : (

                            <div className="table-responsive">

                                <table className="table table-bordered table-hover align-middle">

                                    <thead className="table-light">

                                        <tr>
                                            <th>ID</th>
                                            <th>Reported By</th>
                                            <th>Route</th>
                                            <th>Stop</th>
                                            <th>Report Type</th>
                                            <th>Delay</th>
                                            <th>Date</th>
                                            <th>Confirm</th>
                                            <th>Dispute</th>
                                            <th>Actions</th>
                                        </tr>

                                    </thead>

                                    <tbody>

                                        {filteredReports.map((report) => {

                                            const summary =
                                                voteSummaries[report.id];

                                            return (
                                                <tr key={report.id}>

                                                    <td>
                                                        {report.id}
                                                    </td>

                                                    <td>
                                                        {report.userName || "Unknown"}
                                                    </td>

                                                    <td>
                                                        {getRouteName(report.routeId)}
                                                    </td>

                                                    <td>
                                                        {report.stopName}
                                                    </td>

                                                    <td>
                                                        <span className="badge bg-warning text-dark">
                                                            {report.reportType}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        {report.reportedDelayMinutes ?? 0} Minutes
                                                    </td>

                                                    <td>
                                                        {report.createdAt
                                                            ? new Date(report.createdAt).toLocaleString()
                                                            : "-"}
                                                    </td>

                                                    <td className="text-center">
                                                        {getVoteCount(summary, "CONFIRM")}
                                                    </td>

                                                    <td className="text-center">
                                                        {getVoteCount(summary, "DISPUTE")}
                                                    </td>

                                                    <td>
                                                        <div className="d-flex gap-2">

                                                            <button
                                                                className="btn btn-success btn-sm"
                                                                disabled={votingReportId === report.id}
                                                                onClick={() =>
                                                                    handleVote(report.id, "CONFIRM")
                                                                }
                                                            >
                                                                Confirm
                                                            </button>

                                                            <button
                                                                className="btn btn-danger btn-sm"
                                                                disabled={votingReportId === report.id}
                                                                onClick={() =>
                                                                    handleVote(report.id, "DISPUTE")
                                                                }
                                                            >
                                                                Dispute
                                                            </button>

                                                        </div>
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

            </div>
        </MainLayout>
    );
}

export default Reports;