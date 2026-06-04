import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function Login() {

    const [username, setusername] = useState('');
    const [password, setpassword] = useState('');

    const navigate = useNavigate();

    const log = () => {

        if (!username || !password) {
            toast.error("Please fill all the fields");
            return;
        }

        if (username.length > 10) {
            toast.error("Username should be less than 10 characters");
            return;
        }

        if (password.length < 6) {
            toast.error("Password should be at least 6 characters");
            return;
        }

        axios.post("http://localhost:5000/login", {
            username,
            password
        })
        .then((response) => {

            localStorage.removeItem("admin");
            localStorage.setItem(
                "user",
                JSON.stringify({
                    userId: response.data.userId,
                    username: response.data.username
                })
            );

            toast.success(response.data.message);

            setTimeout(() => {
                navigate("/dashboard");
            }, 1500);

        })
        .catch((err) => {

            console.log(err.response?.data);

            toast.error(
                err.response?.data?.message ||
                "Login failed"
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
                <h1 className="auth-title">Welcome Back</h1>
                <p className="auth-subtitle">Sign in to your TicketHub account</p>

                <div className="auth-form">
                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setusername(e.target.value)}
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setpassword(e.target.value)}
                    />

                    <button onClick={log} className="btn-primary w-full">
                        Login
                    </button>
                </div>

                <div className="auth-footer" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <Link to="/">
                        Don't have an account? Register
                    </Link>
                    <Link to="/admin-login" style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem', display: 'inline-block' }}>
                        Access Admin Panel
                    </Link>
                </div>
            </div>

        </div>
    );
}

export default Login;