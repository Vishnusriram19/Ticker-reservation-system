import { useEffect, useState } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function Mybooking() {

    const [bookings, setBookings] = useState([]);
    const [selectedDate, setSelectedDate] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    const user =
        JSON.parse(localStorage.getItem("user"));
    const today = new Date().toISOString().split("T")[0];

    useEffect(() => {

        axios
            .get(
                `http://localhost:5000/my-bookings/${user.userId}`
            )
            .then((res) => {

                setBookings(res.data);

            })
            .catch((err) => {

                console.log(err);

            });

    }, [user.userId]);

    const handleDateChange = (e) => {

        const value = e.target.value;

        if (value && value > today) {
            toast.error("Future dates are not allowed");
            return;
        }

        setSelectedDate(value);

    };

    const handleCancel = (bookingId) => {
        if (window.confirm("Are you sure you want to cancel this booking?")) {
            axios.delete(`http://localhost:5000/cancel-booking/${bookingId}`)
            .then((res) => {
                toast.success(res.data.message || "Booking cancelled successfully");
                setBookings((prev) => prev.filter((b) => b.BOOKINGID !== bookingId));
            })
            .catch((err) => {
                toast.error(err.response?.data?.message || "Cancellation failed");
            });
        }
    };

    const filteredBookings = bookings.filter((booking) => {
        if (selectedDate) {
            if (!booking.BOOKINGDATE) {
                return false;
            }
            const bookingLocalDate = new Date(booking.BOOKINGDATE).toLocaleDateString('en-CA');
            if (bookingLocalDate !== selectedDate) {
                return false;
            }
        }
        if (searchQuery) {
            const name = booking.EVENTNAME || "";
            if (!name.toLowerCase().includes(searchQuery.toLowerCase())) {
                return false;
            }
        }
        return true;
    });

    return (
        <div className="container">
            <ToastContainer
                position="top-right"
                autoClose={3000}
            />

            <div className="page-header">
                <h2>My Bookings</h2>
                <div className="filter-section">
                    <input
                        type="text"
                        placeholder="Search by movie title..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ maxWidth: '240px', padding: '0.75rem 1rem' }}
                    />
                    <span className="filter-label">Filter by Date:</span>
                    <input
                        type="date"
                        value={selectedDate}
                        onChange={handleDateChange}
                        max={new Date().toISOString().split("T")[0]}
                        className="filter-date-input"
                        onClick={(e) => {
                            try {
                                e.target.showPicker();
                            } catch (err) {
                                console.error(err);
                            }
                        }}
                    />
                </div>
            </div>

            {filteredBookings.length === 0 ? (

                <div className="empty-state">
                    <h3>No bookings found</h3>
                    <p>You haven't made any bookings for the selected date.</p>
                </div>

            ) : (

                <div className="table-wrapper">
                    <table className="booking-table">
                        <thead>
                            <tr>
                                <th>Booking ID</th>
                                <th>Movie Name</th>
                                <th>Seats</th>
                                <th>Total Seats</th>
                                <th>Total Price</th>
                                <th>Booking Date</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredBookings.map((booking) => (
                                <tr key={booking.BOOKINGID}>
                                    <td>{booking.BOOKINGID}</td>
                                    <td>{booking.EVENTNAME}</td>
                                    <td>{booking.BOOKEDSEAT}</td>
                                    <td>{booking.TOTALSEAT}</td>
                                    <td>₹{booking.TOTALPRICE}</td>
                                    <td>
                                        {new Date(
                                            booking.BOOKINGDATE
                                        ).toLocaleDateString()}
                                    </td>
                                    <td>
                                        {booking.EVENTDATE && booking.EVENTDATE.slice(0, 10) >= today && (
                                            <button 
                                                onClick={() => handleCancel(booking.BOOKINGID)}
                                                className="btn-cancel-sm"
                                            >
                                                Cancel
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

            )}

        </div>
    );

}

export default Mybooking;
