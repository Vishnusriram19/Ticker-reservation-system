import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function Booking() {

    const location = useLocation();
    const navigate = useNavigate();

    const {
        eventId,
        selectedSeats,
        totalSeats,
        totalPrice,
        movieName
    } = location.state;

    const user = JSON.parse(localStorage.getItem("user"));

    const bookconfirm = () => {

        axios.post("http://localhost:5000/booking", {

            userId: user.userId,
            eventId,
            selectedSeats,
            totalSeats,
            totalPrice

        })
        .then((response) => {

            toast.success(response.data.message);
            if (response.data.emailStatus === "Email Sent Successfully") {
                toast.success("Email Sent Successfully");
            }

            setTimeout(() => {

                navigate("/confirmation", {
                    state: {
                        eventId,
                        selectedSeats,
                        totalSeats,
                        totalPrice,
                        bookingId: response.data.bookingId,
                        movieName: movieName || `Movie ${eventId}`
                    }
                });

            }, 1500);

        })
        .catch((err) => {

            toast.error(
                err.response?.data?.message ||
                "Booking failed"
            );

        });

    };

    return (
        <div className="container">
            <ToastContainer
                position="top-right"
                autoClose={3000}
            />

            <div className="summary-card">
                <div className="summary-status">
                    <h2 className="summary-title">Booking Confirmation</h2>
                    <p style={{ marginTop: '0.5rem' }}>Please review your ticket details before confirming.</p>
                </div>

                <div className="summary-list">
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
                        <span className="summary-label" style={{ fontWeight: 600, color: 'var(--text-color)' }}>Total Price:</span>
                        <span className="summary-value" style={{ fontWeight: 600, color: 'var(--primary-accent)', fontSize: '1.15rem' }}>₹{totalPrice}</span>
                    </div>
                </div>

                <button onClick={bookconfirm} className="btn-primary summary-action-btn">
                    Confirm Booking
                </button>
            </div>
        </div>
    );
}

export default Booking;