import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import{ useNavigate } from 'react-router-dom';

function Register() {

    const [username, setusername] = useState('');
    const [password, setpassword] = useState('');
    const [mail, setmail] = useState('');
    const [phone, setphone] = useState('');
    const navigate = useNavigate();
    const reg = () => {

        if (!username || !password || !mail || !phone) {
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

        if (!mail.includes('@')) {
            toast.error("Invalid email address");
            return;
        }

        if (isNaN(phone)) {
            toast.error("Phone number must contain only digits");
            return;
        }

        if (phone.length !== 10) {
            toast.error("Phone number should be 10 digits");
            return;
        }

        const data = {
            username,
            email: mail,
            password,
            phone
        };

        axios
            .post("http://localhost:5000/register", data)
            .then((response) => {

                toast.success(response.data.message);
                navigate("/login");
                setusername('');
                setpassword('');
                setmail('');
                setphone('');

            })
            .catch((err) => {

                console.log(err.response?.data);

                toast.error(
                    err.response?.data?.message ||
                    "Registration failed"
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
                <h1 className="auth-title">Create Account</h1>
                <p className="auth-subtitle">Get started with TicketHub</p>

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

                    <input
                        type="email"
                        placeholder="Email"
                        value={mail}
                        onChange={(e) => setmail(e.target.value)}
                    />

                    <input
                        type="text"
                        placeholder="Phone"
                        value={phone}
                        onChange={(e) => setphone(e.target.value)}
                    />

                    <button onClick={reg} className="btn-primary w-full">
                        Register
                    </button>
                </div>

                <div className="auth-footer">
                    <Link to="/login">
                        Already have an account? Login
                    </Link>
                </div>
            </div>

        </div>
    );
}

export default Register;