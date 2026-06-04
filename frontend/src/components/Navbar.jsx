import { Link, useNavigate, useLocation } from "react-router-dom";

function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const user = JSON.parse(localStorage.getItem("user"));

    if (!user || location.pathname === "/login" || location.pathname === "/") {
        return null;
    }

    const handleLogout = () => {
        localStorage.removeItem("user");
        navigate("/login");
    };

    return (
        <nav className="navbar">
            <div className="nav-container">
                <Link to="/dashboard" className="nav-logo">
                    MovieHub
                </Link>
                <div className="nav-links">
                    <Link 
                        to="/dashboard" 
                        className={`nav-link ${location.pathname === "/dashboard" ? "active" : ""}`}
                    >
                        Dashboard
                    </Link>
                    <Link 
                        to="/my-bookings" 
                        className={`nav-link ${location.pathname === "/my-bookings" ? "active" : ""}`}
                    >
                        My Bookings
                    </Link>
                    <button onClick={handleLogout} className="btn-logout">
                        Logout
                    </button>
                </div>
            </div>
        </nav>
    );
}

export default Navbar;
