import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Navbar.module.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) return null;

  return (
    <nav className={styles.navbar}>
      <div className={styles.logo}>
        <Link to={user.role === 'company' ? '/company/dashboard' : '/agent/dashboard'}>
          Neural<span className={styles.accent}>Call</span>
        </Link>
      </div>
      <div className={styles.userSection}>
        <span className={styles.greeting}>
          Welcome, {user.name} {user.role === 'agent' ? `(${user.company?.name || 'Agent'})` : ''}
        </span>
        <button onClick={handleLogout} className={styles.logoutBtn}>
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
