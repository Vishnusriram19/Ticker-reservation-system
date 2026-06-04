import { Link } from "react-router-dom";

function EventCard({ id, name, description, date, time, totalSeats, availableSeats, price, imageUrl }) {
    const formattedDate = date ? new Date(date).toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    }) : 'TBD';

    const formatShowTime = (timeStr) => {
        if (!timeStr) return 'TBD';
        try {
            const [hours, minutes] = timeStr.split(':');
            const h = parseInt(hours, 10);
            const ampm = h >= 12 ? 'PM' : 'AM';
            const displayHours = h % 12 || 12;
            return `${displayHours}:${minutes} ${ampm}`;
        } catch (e) {
            return timeStr;
        }
    };

    const formattedTime = formatShowTime(time);
    const displayImage = imageUrl && imageUrl.startsWith("/uploads/") 
        ? `http://localhost:5000${imageUrl}` 
        : imageUrl;

    return (
        <div className="event-card movie-card">
            {imageUrl && (
                <div className="movie-poster-wrapper">
                    <img 
                        src={displayImage} 
                        alt={name} 
                        className="movie-poster-img"
                        onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "/favicon.svg";
                        }} 
                    />
                </div>
            )}
            <div className="movie-card-content">
                <div className="movie-card-main">
                    <h3 className="event-title movie-title">{name}</h3>
                    <p className="event-desc movie-desc">{description}</p>
                </div>
                
                <div>
                    <div className="event-meta movie-meta">
                        <div className="event-meta-item">
                            <span className="event-meta-label">Show Date</span>
                            <span className="event-meta-val">{formattedDate}</span>
                        </div>
                        <div className="event-meta-item">
                            <span className="event-meta-label">Show Time</span>
                            <span className="event-meta-val">{formattedTime}</span>
                        </div>
                        <div className="event-meta-item">
                            <span className="event-meta-label">Price</span>
                            <span className="event-meta-val movie-price">₹{price}</span>
                        </div>
                        <div className="event-meta-item">
                            <span className="event-meta-label">Available Seats</span>
                            <span className="event-meta-val">{availableSeats !== undefined ? availableSeats : totalSeats} / {totalSeats}</span>
                        </div>
                    </div>

                    <Link 
                        to={`/seat-selection/${id}`} 
                        state={{ movieName: name, price: price }}
                        className="btn-primary event-action-btn movie-action-btn"
                    >
                        Book Ticket
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default EventCard;