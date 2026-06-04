import { useLocation, Link } from "react-router-dom";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function Confirmation() {

    const location = useLocation();

    const {
        bookingId,
        eventId,
        selectedSeats,
        totalSeats,
        totalPrice,
        movieName
    } = location.state;

    const handleDownload = () => {
        const user = JSON.parse(localStorage.getItem("user"));
        if (!user || !user.userId) {
            toast.error("User session not found.");
            return;
        }

        const downloadUrl = `http://localhost:5000/download-ticket/${bookingId}?userId=${user.userId}`;

        axios.get(downloadUrl, { responseType: "blob" })
            .then((response) => {
                const url = window.URL.createObjectURL(new Blob([response.data]));
                const link = document.createElement("a");
                link.href = url;
                link.setAttribute("download", `MovieTicket-${bookingId}.pdf`);
                document.body.appendChild(link);
                link.click();
                link.parentNode.removeChild(link);
                toast.success("Ticket PDF downloaded successfully!");
            })
            .catch((err) => {
                console.error("Download failed:", err);
                toast.error("Failed to download ticket PDF.");
            });
    };

    return (
        <div className="container">
            <ToastContainer position="top-right" autoClose={3000} />
            <div className="summary-card">
                <div className="summary-status">
                    <span className="success-icon">✓</span>
                    <h2 className="summary-title">Booking Confirmed!</h2>
                    <p style={{ marginTop: '0.5rem' }}>Your tickets have been booked successfully.</p>
                </div>

                <div className="summary-list">
                    <div className="summary-item">
                        <span className="summary-label">Booking ID:</span>
                        <span className="summary-value" style={{ fontWeight: 600, color: 'var(--success-color)' }}>{bookingId}</span>
                    </div>

                    <div className="summary-item">
                        <span className="summary-label">Movie Name:</span>
                        <span className="summary-value" style={{ fontWeight: 600 }}>{movieName || `Movie ${eventId}`}</span>
                    </div>

                    <div className="summary-item">
                        <span className="summary-label">Selected Seats:</span>
                        <span className="summary-value">{selectedSeats.join(", ")}</span>
                    </div>

                    <div className="summary-item">
                        <span className="summary-label">Total Seats:</span>
                        <span className="summary-value">{totalSeats}</span>
                    </div>

                    <div className="summary-item" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '0.5rem' }}>
                        <span className="summary-label">Total Paid:</span>
                        <span className="summary-value" style={{ fontWeight: 600, color: 'var(--text-color)' }}>₹{totalPrice}</span>
                    </div>
                </div>

                <button onClick={handleDownload} className="btn-primary summary-action-btn" style={{ marginBottom: '1rem' }}>
                    Download Ticket PDF
                </button>

                <Link to="/dashboard" className="btn-secondary summary-action-btn">
                    Back to Dashboard
                </Link>
            </div>
        </div>
    );
}

export default Confirmation;