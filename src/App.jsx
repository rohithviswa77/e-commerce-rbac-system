import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';

// Dashboard Pages
import SuperAdminDashboard from './pages/SuperAdminDashBoard/SuperAdminDashboard';
import CustomerManagement from './pages/CustomerManagement/CustomerManagement';
import AdminDashboard from './pages/AdminDashboard/AdminDashboard';
import Shop from './pages/Shop/Shop';
import MyOrders from './pages/MyOrders/MyOrders';
import Cart from './pages/cart/cart'; 

//Navbar Pages
import Navbar from './component/Navbar';

//alert message toast
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';


const ProtectedRoute = ({ children, requiredPath }) => {
  const { user, role, permissions, loading } = useAuth();

  if (loading) return <div className="loading-screen">Verifying Credentials...</div>;
  
  if (!user) return <Navigate to="/login" />;
  
  // Superadmin bypasses all path checks
  const isSuperAdmin = role === 'superadmin';
  
  // Dynamic Check: Does their document explicitly allow this specific path?
  const hasPathPermission = permissions && permissions.includes(requiredPath);

  if (!isSuperAdmin && !hasPathPermission) {
    console.error(`Access denied to ${requiredPath}. User permissions:`, permissions);
    return <Navigate to="/shop" />;
  }

  return children;
};

const AppContent = () => {
  const location = useLocation();
  const authPaths = ['/login', '/register', '/forgot-password'];
  const showNavbar = !authPaths.includes(location.pathname);

  
  return (
    <>
     <ToastContainer
        position="top-right"
        autoClose={2000}
        hideProgressBar={false}
        closeOnClick
        pauseOnHover
        theme="light"
      />

      {showNavbar && <Navbar />}
      
      <div className={`main-wrapper ${!showNavbar ? 'auth-mode' : ''}`}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* All routes below now only require the correct path in Firestore */}
          
          <Route 
            path="/shop" 
            element={
              <ProtectedRoute requiredPath="/shop">
                <Shop />
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/orders" 
            element={
              <ProtectedRoute requiredPath="/orders">
                <MyOrders />
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/cart" 
            element={
              <ProtectedRoute requiredPath="/cart">
                <Cart />
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/admin" 
            element={
              <ProtectedRoute requiredPath="/admin">
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          <Route path="/customers" 
          element={
          <ProtectedRoute requiredPath="/customers">
            <CustomerManagement />
            </ProtectedRoute>
          } 
          />

          <Route 
            path="/system" 
            element={
              <ProtectedRoute requiredPath="/system">
                <SuperAdminDashboard />
              </ProtectedRoute>
            } 
          />

          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="*" element={<Navigate to="/shop" />} />
        </Routes>
      </div>
    </>
  );
};

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;