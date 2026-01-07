import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth, db } from '../firebase/firebaseConfig';
import { signOut } from 'firebase/auth';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import './Navbar.css';

const Navbar = () => {
  const { user, role, permissions } = useAuth(); 
  const navigate = useNavigate();
  const location = useLocation(); // Used to highlight the active link
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setCartCount(0);
      return;
    }
    const q = query(collection(db, "cart"), where("userId", "==", user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setCartCount(snapshot.size);
    });
    return () => unsubscribe();
  }, [user]);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  // Icons removed for a cleaner text-based management look
  const navItems = [
    { label: 'Shop', path: '/shop', title: 'Shop' },
    { label: 'My Orders', path: '/orders', title: 'My Orders' }, 
    { label: 'Cart', path: '/cart', title: 'Cart', isCart: true },
    { label: 'Admin', path: '/admin', title: 'Admin Dashboard' }, 
    { label: 'Customer Database', path: '/customers', title: 'Customer Management' },
    { label: 'System', path: '/system', title: 'System Management' }, 
  ];

  return (
    <nav className="side-navbar">
      <div className="nav-logo">
        <h2>CLOTHING STORE</h2>
      </div>

      <div className="nav-links-container">
        {navItems.map((item) => {
          // Check if user has permission via the "Activation Switch" logic
          const hasAccess = role === 'superadmin' || (permissions && permissions.includes(item.path));

          if (hasAccess) {
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.path} 
                title={item.title} 
                to={item.path} 
                className={`nav-item-link ${isActive ? 'active' : ''}`}
              >
                <span className="nav-label">{item.label}</span>
                {item.isCart && cartCount > 0 && (
                  <span className="cart-badge">{cartCount}</span>
                )}
              </Link>
            );
          }
          return null;
        })}
      </div>

      <div className="nav-footer">
        <div className="user-info">
          <p className="user-email-display">{user?.email}</p>
          <p className="user-role-badge">{role}</p>
        </div>
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
};

export default Navbar;