function Seat({
    seatno,
    isSelected,
    isBooked,
    onSeatclick
}) {
    const seatClass = isBooked 
        ? "seat booked" 
        : isSelected 
        ? "seat selected" 
        : "seat available";

    return (
        <button
            disabled={isBooked}
            onClick={() => onSeatclick(seatno)}
            className={seatClass}
        >
            {seatno}
        </button>
    );
}

export default Seat;