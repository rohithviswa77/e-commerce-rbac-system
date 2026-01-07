import React, { useState } from 'react';
import { auth, db } from '../../firebase/firebaseConfig';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { setDoc, doc } from 'firebase/firestore';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import './Auth.css';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false); // State for visibility toggle
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      // Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Create a matching document in Firestore with the "user" role
      await setDoc(doc(db, "users", user.uid), {
        email: user.email,
        role: "user",
        uid: user.uid,
        createdAt: new Date()
      });
      toast.success("Registration successful! You can now log in.");
      
      setTimeout(() => {
      navigate('/shop');
    }, 2000);
    } catch (err) {
      toast.error(err.message || "Failed to register.");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Sign Up</h2>
        <p className="auth-subtitle">Create an account to start shopping</p>
        
        <form className="auth-form" onSubmit={handleRegister}>
          <label>Email Address</label>
          <input 
            type="email" 
            placeholder="Email" 
            required 
            value={email} // Controlled input
            onChange={(e) => setEmail(e.target.value)} 
          />
          
          <label>Password</label>
          <div className="password-input-wrapper">
            <input 
              type={showPassword ? "text" : "password"} 
              placeholder="Password" 
              required 
              value={password} // Controlled input
              onChange={(e) => setPassword(e.target.value)} 
            />
            <button 
              type="button" 
              className="toggle-password-btn"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          
          <button type="submit" className="auth-btn">Create Account</button>
        </form>

        <div className="auth-footer">
          <p>Already have an account? <Link to="/login">Login here</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Register;