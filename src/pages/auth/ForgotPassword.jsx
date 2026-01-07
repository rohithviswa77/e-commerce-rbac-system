import React, { useState } from 'react';
import { auth } from '../../firebase/firebaseConfig';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Link } from 'react-router-dom';
import './Auth.css';
import { toast } from 'react-toastify';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [isError, setIsError] = useState(false);
  
  const handleReset = async (e) => {
    e.preventDefault();
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success("Password reset email sent! Check your inbox.");
      setIsError(false);
    } catch (err) {
      toast.error("Error: " + err.message);
      setIsError(true);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Reset Password</h2>
        <p className="auth-subtitle">Enter your email to recover your account</p>
        
        {msg && (
          <div className={isError ? "error-msg" : "success-msg"} 
               style={!isError ? { backgroundColor: '#E8F5E9', color: '#2E7D32', padding: '10px', borderRadius: '4px', marginBottom: '15px', fontSize: '0.8rem' } : {}}>
            {msg}
          </div>
        )}
        
        <form className="auth-form" onSubmit={handleReset}>
          <label>Email Address</label>
          <input 
            type="email" 
            placeholder="Enter your email" 
            required 
            onChange={(e) => setEmail(e.target.value)} 
          />
          
          <button type="submit" className="auth-btn">
            Send Reset Link
          </button>
        </form>

        <div className="auth-footer">
          <Link to="/login" className="forgot-password-link">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;