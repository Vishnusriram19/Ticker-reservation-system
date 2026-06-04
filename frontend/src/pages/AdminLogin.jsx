import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function AdminLogin() {
    const [username, setusername] = useState('');
    const [password, setpassword] = useState('');
    const navigate = useNavigate();

    const log = () => {
        if (!username || !password) {
            toast.error("Please fill all the fields");
            return;
        }

        axios.post("http://localhost:5000/admin-login", {
            username,
            password
        })
        .then((response) => {
            localStorage.removeItem("user");
            localStorage.setItem(
                "admin",
                JSON.stringify({
                    adminId: response.data.adminId,
                    username: response.data.username
                })
            );

            toast.success(response.data.message);

            setTimeout(() => {
                navigate("/admin");
            }, 1500);
        })
        .catch((err) => {
            console.log(err.response?.data);
            toast.error(
                err.response?.data?.message ||
                "Admin login failed"
            );
        });
    };

    return (
        <div className="auth-wrapper">
            <ToastContainer
                position="top-right"
                autoClose={3000}
            />

            <div className="auth-card">
                <h1 className="auth-title">Admin Access</h1>
                <p className="auth-subtitle">Sign in to control center</p>

                <div className="auth-form">
                    <input
                        type="text"
                        placeholder="Admin Username"
                        value={username}
                        onChange={(e) => setusername(e.target.value)}
                    />

                    <input
                        type="password"
                        placeholder="Admin Password"
                        value={password}
                        onChange={(e) => setpassword(e.target.value)}
                    />

                    <button onClick={log} className="btn-primary w-full">
                        Sign In as Admin
                    </button>
                </div>

                <div className="auth-footer" style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                    <Link to="/login" style={{ color: 'var(--primary-accent)', textDecoration: 'none', fontWeight: '500' }}>
                        Back to Customer Login
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default AdminLogin;
