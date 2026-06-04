import {BrowserRouter as Router, Routes, Route} from 'react-router-dom';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Seatsele from './pages/Seatsele.jsx';
import Booking from './pages/Booking.jsx';
import Confirmation from './pages/Confirmation.jsx';
import Mybooking from "./pages/Mybooking";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminProtectedRoute from "./components/AdminProtectedRoute.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import Navbar from "./components/Navbar.jsx";
import ChatBot from "./components/ChatBot.jsx";
import './App.css';
function App(){
  return(<div>
    <Router>
      <Navbar />
      <Routes>
        <Route path='/login' element={<Login/>}/>
        <Route path='/' element={<Register/>}/>
        <Route path='/admin-login' element={<AdminLogin/>}/>
        <Route element={<ProtectedRoute />}>
          <Route path='/dashboard' element={<Dashboard/>}/>
          <Route path='/seat-selection/:id' element={<Seatsele/>}/>
          <Route path='/booking' element={<Booking/>}/>
          <Route path='/confirmation' element={<Confirmation/>}/>
          <Route path="/my-bookings" element={<Mybooking />}/>
        </Route>
        <Route element={<AdminProtectedRoute />}>
          <Route path='/admin' element={<AdminDashboard/>}/>
        </Route>
      </Routes>
      <ChatBot />
    </Router>
  </div>)
}
export default App;
