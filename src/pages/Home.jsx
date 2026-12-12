import { Link } from "react-router-dom";
import MainLayout from "../components/MainLayout";

function Home() {

    return (
        <MainLayout>

            {/* Hero Section */}

            <section className="container-fluid bg-primary text-white rounded p-5 mt-3">

                <div className="row align-items-center">

                    <div className="col-md-7">

                        <h1 className="display-4 fw-bold">
                            Welcome to TransitPulse
                        </h1>

                        <p className="lead mt-3">
                            Smart public transportation monitoring
                            powered by real-time commuter reports
                            and delay predictions.
                        </p>

                        <div className="mt-4">

                            <Link
                                to="/routes"
                                className="btn btn-light btn-lg me-3"
                            >
                                Explore Routes
                            </Link>

                            <Link
                                to="/reports"
                                className="btn btn-outline-light btn-lg"
                            >
                                Report Delay
                            </Link>

                        </div>

                    </div>

                    <div className="col-md-5 text-center mt-4 mt-md-0">

                        <div style={{ fontSize: "120px" }}>
                            🚌
                        </div>

                        <h3>Travel Smarter</h3>

                        <p>
                            Stay informed. Save time.
                        </p>

                    </div>

                </div>

            </section>


            {/* About Section */}

            <section className="container mt-5">

                <div className="text-center mb-4">

                    <h2 className="fw-bold">
                        About TransitPulse
                    </h2>

                    <p className="text-muted">
                        Making public transportation smarter and more reliable.
                    </p>

                </div>

                <div className="row">

                    <div className="col-md-4 mb-3">

                        <div className="card shadow-sm h-100">

                            <div className="card-body text-center">

                                <div style={{ fontSize: "45px" }}>
                                    🚌
                                </div>

                                <h5 className="mt-3">
                                    Transport Routes
                                </h5>

                                <p className="text-muted">
                                    Explore available transport routes
                                    and their stops.
                                </p>

                            </div>

                        </div>

                    </div>


                    <div className="col-md-4 mb-3">

                        <div className="card shadow-sm h-100">

                            <div className="card-body text-center">

                                <div style={{ fontSize: "45px" }}>
                                    📢
                                </div>

                                <h5 className="mt-3">
                                    Commuter Reports
                                </h5>

                                <p className="text-muted">
                                    Share transport delays, traffic
                                    and crowding information.
                                </p>

                            </div>

                        </div>

                    </div>


                    <div className="col-md-4 mb-3">

                        <div className="card shadow-sm h-100">

                            <div className="card-body text-center">

                                <div style={{ fontSize: "45px" }}>
                                    📊
                                </div>

                                <h5 className="mt-3">
                                    Delay Predictions
                                </h5>

                                <p className="text-muted">
                                    View estimated transport delays
                                    using commuter information.
                                </p>

                            </div>

                        </div>

                    </div>

                </div>

            </section>


            {/* Features Section */}

            <section className="container mt-5 mb-5">

                <h2 className="text-center fw-bold mb-4">
                    Why Choose TransitPulse?
                </h2>

                <div className="row text-center">

                    <div className="col-md-3 mb-3">
                        <h2>⚡</h2>
                        <h6>Real-Time Updates</h6>
                        <p className="text-muted">
                            Receive live transport information.
                        </p>
                    </div>

                    <div className="col-md-3 mb-3">
                        <h2>👥</h2>
                        <h6>Community Powered</h6>
                        <p className="text-muted">
                            Information shared by commuters.
                        </p>
                    </div>

                    <div className="col-md-3 mb-3">
                        <h2>🎯</h2>
                        <h6>Smart Predictions</h6>
                        <p className="text-muted">
                            Get estimated transport delays.
                        </p>
                    </div>

                    <div className="col-md-3 mb-3">
                        <h2>🗺️</h2>
                        <h6>Route Information</h6>
                        <p className="text-muted">
                            Explore transport routes and stops.
                        </p>
                    </div>

                </div>

            </section>


            {/* Footer */}

            <footer className="bg-dark text-white text-center p-4">

                <h5>TransitPulse</h5>

                <p className="mb-0">
                    Smart Local Transport Monitoring System
                </p>

                <small>
                    © 2026 TransitPulse. All Rights Reserved.
                </small>

            </footer>

        </MainLayout>
    );
}

export default Home;