import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function AdminDashboard() {
    const navigate = useNavigate();
    const [movies, setMovies] = useState([]);
    
    // Analytics states
    const [stats, setStats] = useState({
        totalMovies: 0,
        totalUsers: 0,
        totalBookings: 0,
        totalRevenue: 0
    });
    const [topMovies, setTopMovies] = useState([]);
    const [recentBookings, setRecentBookings] = useState([]);
    
    // Form fields
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState("");
    const [date, setDate] = useState("");
    const [time, setTime] = useState("");
    const [totalSeats, setTotalSeats] = useState("100");
    const [imageUrl, setImageUrl] = useState("");
    
    const [uploading, setUploading] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const fetchAnalytics = () => {
        axios.get("http://localhost:5000/admin/stats")
            .then((res) => {
                setStats(res.data);
            })
            .catch((err) => {
                console.error("Error fetching stats:", err);
            });

        axios.get("http://localhost:5000/admin/top-movies")
            .then((res) => {
                setTopMovies(res.data);
            })
            .catch((err) => {
                console.error("Error fetching top movies:", err);
            });

        axios.get("http://localhost:5000/admin/recent-bookings")
            .then((res) => {
                setRecentBookings(res.data);
            })
            .catch((err) => {
                console.error("Error fetching recent bookings:", err);
            });
    };

    const fetchMovies = (silent = false) => {
        axios.get("http://localhost:5000/movies")
            .then((res) => {
                setMovies(res.data);
            })
            .catch((err) => {
                console.error(err);
                if (!silent) {
                    toast.error("Failed to load movies");
                }
            });
        fetchAnalytics();
    };

    useEffect(() => {
        fetchMovies();
        const interval = setInterval(() => {
            fetchMovies(true);
        }, 3000); // Poll every 3 seconds for real-time dashboard data updates

        return () => clearInterval(interval);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("admin");
        navigate("/admin-login");
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("poster", file);

        setUploading(true);
        axios.post("http://localhost:5000/upload-poster", formData, {
            headers: {
                "Content-Type": "multipart/form-data"
            }
        })
        .then((res) => {
            setImageUrl(res.data.imageUrl);
            toast.success("Poster uploaded successfully");
        })
        .catch((err) => {
            console.error(err);
            toast.error("Failed to upload poster");
        })
        .finally(() => {
            setUploading(false);
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!name || !description || !price || !date || !time || !totalSeats || !imageUrl) {
            toast.toast?.error ? toast.error("Please fill all fields and upload a poster") : alert("Please fill all fields and upload a poster");
            return;
        }

        const movieData = {
            name,
            description,
            price: parseInt(price, 10),
            date,
            time,
            totalSeats: parseInt(totalSeats, 10),
            imageUrl
        };

        if (editingId) {
            // Update Movie
            axios.put(`http://localhost:5000/movie/${editingId}`, movieData)
                .then((res) => {
                    toast.success(res.data.message || "Movie updated successfully");
                    resetForm();
                    fetchMovies();
                })
                .catch((err) => {
                    console.error(err);
                    toast.error(err.response?.data?.message || "Failed to update movie");
                });
        } else {
            // Add Movie
            axios.post("http://localhost:5000/add-movie", movieData)
                .then((res) => {
                    toast.success(res.data.message || "Movie added successfully");
                    resetForm();
                    fetchMovies();
                })
                .catch((err) => {
                    console.error(err);
                    toast.error(err.response?.data?.message || "Failed to add movie");
                });
        }
    };

    const handleEdit = (movie) => {
        setEditingId(movie.EVENTID);
        setName(movie.EVENTNAME);
        setDescription(movie.DESCRIPTION);
        setPrice(movie.PRICE);
        
        if (movie.EVENTDATE) {
            setDate(movie.EVENTDATE.slice(0, 10));
        } else {
            setDate("");
        }
        
        setTime(movie.EVENTTIME || "");
        setTotalSeats(movie.TOTALSEATS || "100");
        setImageUrl(movie.IMAGEURL || "");
    };

    const handleDelete = (id) => {
        if (window.confirm("Are you sure you want to delete this movie?")) {
            axios.delete(`http://localhost:5000/movie/${id}`)
                .then((res) => {
                    toast.success(res.data.message || "Movie deleted successfully");
                    fetchMovies();
                    if (editingId === id) resetForm();
                })
                .catch((err) => {
                    console.error(err);
                    toast.error("Failed to delete movie");
                });
        }
    };

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setDescription("");
        setPrice("");
        setDate("");
        setTime("");
        setTotalSeats("100");
        setImageUrl("");
    };

    return (
        <div className="container">
            <ToastContainer position="top-right" autoClose={3000} />
            
            <div className="page-header">
                <h2>Admin Dashboard</h2>
                <button onClick={handleLogout} className="btn-danger">
                    Admin Logout
                </button>
            </div>

            {/* Analytics Section */}
            <div style={{ marginBottom: "2.5rem" }}>
                <h3 style={{ borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem", marginBottom: "1.25rem" }}>Dashboard Overview</h3>
                
                {/* Stats Cards */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
                    <div className="checkout-card" style={{ padding: "1.5rem", textAlign: "center" }}>
                        <span className="filter-label">Total Movies</span>
                        <h3 style={{ fontSize: "2rem", margin: "0.5rem 0 0 0", color: "var(--text-color)" }}>{stats.totalMovies}</h3>
                    </div>
                    <div className="checkout-card" style={{ padding: "1.5rem", textAlign: "center" }}>
                        <span className="filter-label">Total Users</span>
                        <h3 style={{ fontSize: "2rem", margin: "0.5rem 0 0 0", color: "var(--text-color)" }}>{stats.totalUsers}</h3>
                    </div>
                    <div className="checkout-card" style={{ padding: "1.5rem", textAlign: "center" }}>
                        <span className="filter-label">Total Bookings</span>
                        <h3 style={{ fontSize: "2rem", margin: "0.5rem 0 0 0", color: "var(--text-color)" }}>{stats.totalBookings}</h3>
                    </div>
                    <div className="checkout-card" style={{ padding: "1.5rem", textAlign: "center" }}>
                        <span className="filter-label">Total Revenue</span>
                        <h3 style={{ fontSize: "2rem", margin: "0.5rem 0 0 0", color: "var(--success-color)" }}>₹{stats.totalRevenue?.toLocaleString('en-IN') || 0}</h3>
                    </div>
                </div>

                {/* Reports Flex Section */}
                <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: "2rem" }}>
                    {/* Top Movies List */}
                    <div className="checkout-card" style={{ flex: "1 1 300px", minWidth: "300px" }}>
                        <h4 className="checkout-title" style={{ fontSize: "1.1rem" }}>Most Booked Movies</h4>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                            {topMovies.length === 0 ? (
                                <p className="text-center" style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>No bookings recorded yet.</p>
                            ) : (
                                topMovies.map((movie, index) => (
                                    <div key={index} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem" }}>
                                        <span style={{ fontSize: "0.95rem" }}>{index + 1}. {movie.EVENTNAME}</span>
                                        <span style={{ fontWeight: "600", color: "var(--primary-accent)", fontSize: "0.95rem" }}>{movie.BOOKINGS} bookings</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Recent Bookings Table */}
                    <div className="checkout-card" style={{ flex: "2 2 500px", minWidth: "320px" }}>
                        <h4 className="checkout-title" style={{ fontSize: "1.1rem" }}>Recent Bookings</h4>
                        <div className="table-wrapper" style={{ marginTop: "0", maxHeight: "300px", overflowY: "auto" }}>
                            <table className="booking-table">
                                <thead>
                                    <tr>
                                        <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem" }}>ID</th>
                                        <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem" }}>Movie</th>
                                        <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem" }}>User</th>
                                        <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem" }}>Seats</th>
                                        <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem" }}>Price</th>
                                        <th style={{ padding: "0.75rem 1rem", fontSize: "0.75rem" }}>Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentBookings.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="text-center" style={{ padding: "1.5rem", fontSize: "0.9rem" }}>No bookings found.</td>
                                        </tr>
                                    ) : (
                                        recentBookings.map((booking) => (
                                            <tr key={booking.BOOKINGID}>
                                                <td style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--text-color)", fontSize: "0.85rem" }}>{booking.BOOKINGID}</td>
                                                <td style={{ padding: "0.75rem 1rem", fontSize: "0.85rem" }}>{booking.EVENTNAME}</td>
                                                <td style={{ padding: "0.75rem 1rem", fontSize: "0.85rem" }}>{booking.USERNAME}</td>
                                                <td style={{ padding: "0.75rem 1rem", fontSize: "0.85rem" }}>{booking.BOOKEDSEAT}</td>
                                                <td style={{ padding: "0.75rem 1rem", color: "var(--success-color)", fontWeight: "600", fontSize: "0.85rem" }}>₹{booking.TOTALPRICE}</td>
                                                <td style={{ padding: "0.75rem 1rem", fontSize: "0.8rem" }}>
                                                    {booking.BOOKINGDATE ? booking.BOOKINGDATE.slice(0, 10) : ""}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <h3 style={{ borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem", marginBottom: "1.5rem" }}>Movie Directory & Control</h3>

            <div className="admin-grid">
                {/* Movie Form */}
                <div className="checkout-card">
                    <h3 className="checkout-title">{editingId ? "Edit Movie" : "Add New Movie"}</h3>
                    <form onSubmit={handleSubmit} className="auth-form">
                        <div>
                            <span className="filter-label">Movie Title</span>
                            <input 
                                type="text" 
                                placeholder="e.g. Inception" 
                                value={name} 
                                onChange={(e) => setName(e.target.value)} 
                            />
                        </div>

                        <div>
                            <span className="filter-label">Genre / Description</span>
                            <input 
                                type="text" 
                                placeholder="e.g. Sci-Fi Adventure" 
                                value={description} 
                                onChange={(e) => setDescription(e.target.value)} 
                            />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                            <div>
                                <span className="filter-label">Ticket Price (₹)</span>
                                <input 
                                    type="number" 
                                    placeholder="Price" 
                                    value={price} 
                                    onChange={(e) => setPrice(e.target.value)} 
                                />
                            </div>
                            <div>
                                <span className="filter-label">Total Seats</span>
                                <input 
                                    type="number" 
                                    placeholder="Seats" 
                                    value={totalSeats} 
                                    onChange={(e) => setTotalSeats(e.target.value)} 
                                />
                            </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                            <div>
                                <span className="filter-label">Show Date</span>
                                <input 
                                    type="date" 
                                    value={date} 
                                    onChange={(e) => setDate(e.target.value)} 
                                    onClick={(e) => {
                                        try {
                                            e.target.showPicker();
                                        } catch (err) {
                                            console.error(err);
                                        }
                                    }}
                                />
                            </div>
                            <div>
                                <span className="filter-label">Show Time</span>
                                <input 
                                    type="time" 
                                    value={time} 
                                    onChange={(e) => setTime(e.target.value)} 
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

                        <div>
                            <span className="filter-label" style={{ display: "block", marginBottom: "0.25rem" }}>Poster Image</span>
                            <input 
                                type="file" 
                                accept="image/*" 
                                onChange={handleFileChange} 
                                style={{ padding: "0.5rem", width: "100%", background: "var(--surface-color)" }}
                            />
                            {uploading && <p style={{ fontSize: "0.8rem", color: "var(--primary-accent)", marginTop: "0.25rem" }}>Uploading poster...</p>}
                            
                            {imageUrl && (
                                <div style={{ marginTop: "1rem" }}>
                                    <span className="filter-label">Poster Preview:</span>
                                    <div className="movie-poster-wrapper" style={{ maxWidth: "120px", marginTop: "0.5rem", borderRadius: "6px" }}>
                                        <img 
                                            src={imageUrl.startsWith("/uploads/") ? `http://localhost:5000${imageUrl}` : imageUrl} 
                                            alt="Preview" 
                                            className="movie-poster-img"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
                            <button type="submit" className="btn-primary w-full">
                                {editingId ? "Update Movie" : "Add Movie"}
                            </button>
                            {editingId && (
                                <button type="button" onClick={resetForm} className="btn-secondary">
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Movie List Table */}
                <div className="checkout-card" style={{ flexGrow: 2 }}>
                    <h3 className="checkout-title">Movie Directory</h3>
                    <div className="table-wrapper" style={{ marginTop: "0", maxHeight: "500px", overflowY: "auto" }}>
                        <table className="booking-table">
                            <thead>
                                <tr>
                                    <th>Poster</th>
                                    <th>Movie Name</th>
                                    <th>Genre</th>
                                    <th>Price</th>
                                    <th>Date/Time</th>
                                    <th>Seats</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {movies.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="text-center" style={{ padding: "2rem" }}>No movies found.</td>
                                    </tr>
                                ) : (
                                    movies.map((movie) => (
                                        <tr key={movie.EVENTID}>
                                            <td>
                                                <div style={{ width: "45px", height: "65px", position: "relative", overflow: "hidden", borderRadius: "4px" }}>
                                                    <img 
                                                        src={movie.IMAGEURL && movie.IMAGEURL.startsWith("/uploads/") ? `http://localhost:5000${movie.IMAGEURL}` : movie.IMAGEURL} 
                                                        alt={movie.EVENTNAME} 
                                                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                                    />
                                                </div>
                                            </td>
                                            <td style={{ fontWeight: 600, color: "var(--text-color)" }}>{movie.EVENTNAME}</td>
                                            <td style={{ fontSize: "0.85rem" }}>{movie.DESCRIPTION}</td>
                                            <td>₹{movie.PRICE}</td>
                                            <td style={{ fontSize: "0.8rem" }}>
                                                {movie.EVENTDATE ? movie.EVENTDATE.slice(0, 10) : ""}<br/>
                                                {movie.EVENTTIME || ""}
                                            </td>
                                            <td>{movie.TOTALSEATS}</td>
                                            <td>
                                                <div style={{ display: "flex", gap: "0.5rem" }}>
                                                    <button 
                                                        onClick={() => handleEdit(movie)} 
                                                        className="btn-cancel-sm" 
                                                        style={{ borderColor: "rgba(124, 58, 237, 0.4)", color: "var(--primary-accent)" }}
                                                    >
                                                        Edit
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDelete(movie.EVENTID)} 
                                                        className="btn-cancel-sm"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default AdminDashboard;
