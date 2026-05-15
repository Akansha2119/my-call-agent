import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import ThreeBackground from '../components/ThreeBackground';
import GlassCard from '../components/GlassCard';
import { useAuth } from '../context/AuthContext';
import styles from './Auth.module.css';

const AgentLogin = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post('/auth/agent/login', formData);
      login(res.data.user, res.data.token);
      toast.success('Login successful!');
      navigate('/agent/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <ThreeBackground />
      <div className={styles.content}>
        <GlassCard className={styles.authCard}>
          <h2 className={styles.title}>Agent Login</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input type="email" name="email" className="form-input" required onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" name="password" className="form-input" required onChange={handleChange} />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          <div className={styles.footer}>
            Are you a company? <Link to="/company/login">Company Login</Link>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default AgentLogin;
