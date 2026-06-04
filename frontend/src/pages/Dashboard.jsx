import EventCard from "../components/Eventcard";
import axios from "axios";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
function Dashboard() {

    const [events, setEvents] = useState([]);
    const [selectedDate, setSelectedDate] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const navigate = useNavigate();

    const today = new Date().toISOString().split("T")[0];

    useEffect(() => {
        const fetchEvents = () => {
            axios.get("http://localhost:5000/events")
                .then((response) => {
                    setEvents(response.data);
                })
                .catch((error) => {
                    console.error("Error fetching events:", error);
                });
        };

        fetchEvents();
        const interval = setInterval(fetchEvents, 3000); // Poll every 3 seconds for real-time seat updates

        return () => clearInterval(interval);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("user");
        navigate("/login");
    };

    const handleDateChange = (e) => {
        const value = e.target.value;
        if (value && value < today) {
            alert("Past dates are not allowed");
            return;
        }
        setSelectedDate(value);
    };

    const filteredEvents = events.filter((event) => {
        if (selectedDate) {
            if (selectedDate < today) {
                return false;
            }
            if (!event.EVENTDATE) {
                return false;
            }
            const eventLocalDate = new Date(event.EVENTDATE).toLocaleDateString('en-CA');
            if (eventLocalDate !== selectedDate) {
                return false;
            }
        }
        if (searchQuery) {
            const name = event.EVENTNAME || "";
            if (!name.toLowerCase().includes(searchQuery.toLowerCase())) {
                return false;
            }
        }
        return true;
    });

    return (
        <div className="container">

            <div className="page-header">
                <h2>Available Movies</h2>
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
                        onClick={(e) => {
                            try {
                                e.target.showPicker();
                            } catch (err) {
                                console.error(err);
                            }
                        }}
                        min={new Date().toISOString().split("T")[0]}
                        className="filter-date-input"
                    />
                </div>
            </div>

            {filteredEvents.length === 0 ? (

                <div className="empty-state">
                    <h3>No movies found</h3>
                    <p>There are no movies scheduled for the selected date.</p>
                </div>

            ) : (

                <div className="events-grid">
                    {filteredEvents.map((event) => (

                        <EventCard
                            key={event.EVENTID}
                            id={event.EVENTID}
                            name={event.EVENTNAME}
                            description={event.DESCRIPTION}
                            date={event.EVENTDATE}
                            time={event.EVENTTIME}
                            totalSeats={event.TOTALSEATS}
                            availableSeats={event.AVAILABLESEATS}
                            price={event.PRICE}
                            imageUrl={event.IMAGEURL}
                        />

                    ))}
                </div>

            )}
        </div>
    );
}

export default Dashboard;
