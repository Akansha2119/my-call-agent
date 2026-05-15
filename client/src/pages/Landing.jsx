import React from 'react';
import { Link } from 'react-router-dom';
import ThreeBackground from '../components/ThreeBackground';
import styles from './Landing.module.css';

const Landing = () => {
  return (
    <div className={styles.container}>
      <ThreeBackground />
      <div className={styles.content}>
        <h1 className={styles.heroText}>Train Smarter. Close Better.</h1>
        <p className={styles.subtitle}>
          The ultimate AI-powered call agent simulation and evaluation platform.
        </p>
        <div className={styles.buttonGroup}>
          <Link to="/company/login" className={styles.btnPrimary}>
            Company Login
          </Link>
          <Link to="/agent/login" className={styles.btnSecondary}>
            Agent Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Landing;
