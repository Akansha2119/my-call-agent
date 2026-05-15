import React from 'react';
import styles from './Loader.module.css';

const Loader = ({ fullScreen = false }) => {
  if (fullScreen) {
    return (
      <div className={styles.fullScreenLoader}>
        <div className={styles.spinner}></div>
      </div>
    );
  }
  
  return <div className={styles.spinner}></div>;
};

export default Loader;
