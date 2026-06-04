import { useParams, useLocation } from "react-router-dom";
import Seat from "../components/Seat";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
function Seatsele() {
    const navigate = useNavigate();
    const { id } = useParams();
    const location = useLocation();
    const [bookedSeats, setBookedSeats] = useState([]);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [movieName, setMovieName] = useState(location.state?.movieName || "");
    const [ticketPrice, setTicketPrice] = useState(location.state?.price || 250);
    const [totalSeats, setTotalSeats] = useState(100);

    const totalPrice = selectedSeats.length * ticketPrice;
    
    useEffect(() => {
        const fetchBookedSeats = () => {
            axios
                .get(`http://localhost:5000/booked-seats/${id}`)
                .then((res) => {
                    setBookedSeats(res.data);
                })
                .catch((err) => {
                    console.log(err);
                });
        };

        const fetchMovieDetails = () => {
            axios
                .get("http://localhost:5000/events")
                .then((res) => {
                    const movie = res.data.find(m => String(m.EVENTID) === String(id));
                    if (movie) {
                        setMovieName(movie.EVENTNAME);
                        setTicketPrice(movie.PRICE);
                        setTotalSeats(movie.TOTALSEATS || 100);
                    }
                })
                .catch((err) => {
                    console.log("Error fetching movie details:", err);
                });
        };

        fetchBookedSeats();
        fetchMovieDetails();

        const interval = setInterval(fetchBookedSeats, 3000); // Poll booked seats every 3 seconds

        return () => clearInterval(interval);
    }, [id]);
    const book=()=>{
       navigate("/booking", {
    state: {
        eventId: id,
        selectedSeats,
        totalSeats: selectedSeats.length,
        totalPrice,
        movieName: movieName || `Movie ${id}`
    }
});
    }
    const handleSeatClick = (seatno) => {

        if (selectedSeats.includes(seatno)) {

            setSelectedSeats(
                selectedSeats.filter((seat) => seat !== seatno)
            );

        } else {

            setSelectedSeats([
                ...selectedSeats,
                seatno
            ]);

        }
    };

    const getRowLabel = (index) => {
        let label = "";
        let temp = index;
        while (temp >= 0) {
            label = String.fromCharCode((temp % 26) + 65) + label;
            temp = Math.floor(temp / 26) - 1;
        }
        return label;
    };

    const rows = [];
    const seatsByRow = {};
    for (let i = 0; i < totalSeats; i++) {
        const rowIndex = Math.floor(i / 10);
        const colIndex = (i % 10) + 1;
        const rowLabel = getRowLabel(rowIndex);
        if (!seatsByRow[rowLabel]) {
            seatsByRow[rowLabel] = [];
            rows.push(rowLabel);
        }
        seatsByRow[rowLabel].push(`${rowLabel}${colIndex}`);
    }

    return (
        <div className="container">
            <h1 className="mb-4">Seat Selection</h1>
            <p className="mb-4">Select your preferred seats for <strong>{movieName || `Movie ${id}`}</strong></p>

            <div className="seat-selection-container">
                <div className="screen-container">
                    <div className="screen-line"></div>
                    <div className="screen-text">Screen</div>

                    <div className="legend">
                        <div className="legend-item">
                            <span className="legend-color available"></span>
                            <span>Available</span>
                        </div>
                        <div className="legend-item">
                            <span className="legend-color selected"></span>
                            <span>Selected</span>
                        </div>
                        <div className="legend-item">
                            <span className="legend-color booked"></span>
                            <span>Booked</span>
                        </div>
                    </div>

                    <div className="cinema-grid">
                        {rows.map((r) => (
                            <div className="seat-row" key={r}>
                                {seatsByRow[r].map((seatno) => (
                                    <Seat
                                        key={seatno}
                                        seatno={seatno}
                                        isSelected={selectedSeats.includes(seatno)}
                                        isBooked={bookedSeats.includes(seatno)}
                                        onSeatclick={handleSeatClick}
                                    />
                                ))}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="checkout-card">
                    <h3 className="checkout-title">Booking Summary</h3>
                    
                    <div className="checkout-row">
                        <span>Movie Name:</span>
                        <span style={{ fontWeight: 600 }}>{movieName || `Movie ${id}`}</span>
                    </div>

                    <div className="checkout-row">
                        <span>Selected Seats:</span>
                        <span style={{ fontWeight: 600, color: 'var(--text-color)' }}>
                            {selectedSeats.length > 0 ? selectedSeats.join(", ") : "None"}
                        </span>
                    </div>

                    <div className="checkout-row">
                        <span>Ticket Price:</span>
                        <span>₹{ticketPrice}</span>
                    </div>

                    <div className="checkout-row total">
                        <span>Total Price:</span>
                        <span style={{ color: 'var(--primary-accent)' }}>₹{totalPrice}</span>
                    </div>

                    <button 
                        onClick={book} 
                        className="btn-primary checkout-btn" 
                        disabled={selectedSeats.length === 0}
                    >
                        Proceed to Booking
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Seatsele;