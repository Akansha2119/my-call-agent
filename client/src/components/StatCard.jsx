import React from 'react';
import styles from './StatCard.module.css';

const StatCard = ({ title, value, color = 'primary' }) => {
  return (
    <div className={`${styles.statCard} ${styles[color]}`}>
      <div className={styles.title}>{title}</div>
      <div className={styles.value}>{value}</div>
    </div>
  );
};

export default StatCard;
