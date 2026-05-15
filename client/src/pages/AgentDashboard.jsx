import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import Loader from '../components/Loader';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import styles from './AgentDashboard.module.css';

const AgentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [calls, setCalls] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [callsRes, scenariosRes] = await Promise.all([
        axios.get('/agents/my-calls'),
        axios.get('/scenarios')
      ]);
      setCalls(callsRes.data);
      setScenarios(scenariosRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleStartCall = (scenarioId) => {
    navigate(`/call/${scenarioId}`);
  };

  // Calculate Averages
  const totalCalls = calls.length;
  let avgComm = 0, avgObj = 0, avgSent = 0, overallScore = 0;

  if (totalCalls > 0) {
    avgComm = calls.reduce((acc, call) => acc + (call.scores?.communication || 0), 0) / totalCalls;
    avgObj = calls.reduce((acc, call) => acc + (call.scores?.objectionHandling || 0), 0) / totalCalls;
    avgSent = calls.reduce((acc, call) => acc + (call.scores?.sentimentControl || 0), 0) / totalCalls;
    overallScore = calls.reduce((acc, call) => acc + (call.scores?.overall || 0), 0) / totalCalls;
  }

  const getScoreClass = (score) => {
    if (score >= 80) return styles.scoreGood;
    if (score >= 60) return styles.scoreAverage;
    return styles.scorePoor;
  };

  if (loading) return <Loader fullScreen />;

  return (
    <div className={styles.dashboard}>
      <div className={styles.header}>
        <h2>Agent Workspace</h2>
      </div>

      <div className={styles.statsGrid}>
        <StatCard title="Overall Score" value={`${Math.round(overallScore)}%`} color="primary" />
        <StatCard title="Communication" value={`${Math.round(avgComm)}%`} color="accent" />
        <StatCard title="Objection Handling" value={`${Math.round(avgObj)}%`} color="primary" />
        <StatCard title="Sentiment Control" value={`${Math.round(avgSent)}%`} color="accent" />
      </div>

      <h3 className={styles.sectionTitle}>Available Scenarios</h3>
      <div className={styles.scenarioGrid}>
        {scenarios.length === 0 ? (
          <p style={{ color: 'rgba(255, 255, 255, 0.5)' }}>No scenarios available.</p>
        ) : (
          scenarios.map((scenario) => (
            <div key={scenario._id} className={styles.scenarioCard}>
              <div className={styles.scenarioHeader}>
                <h4>{scenario.title}</h4>
                <span className={`${styles.difficultyBadge} ${styles[scenario.difficulty] || ''}`}>
                  {scenario.difficulty}
                </span>
              </div>
              <p className={styles.scenarioDesc}>{scenario.description}</p>
              <button 
                className={styles.startCallBtn}
                onClick={() => handleStartCall(scenario._id)}
              >
                Start Call
              </button>
            </div>
          ))
        )}
      </div>

      <h3 className={styles.sectionTitle} style={{ marginTop: '2rem' }}>Call History</h3>
      
      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Date</th>
              <th>Scenario</th>
              <th>Duration</th>
              <th>Overall Score</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {calls.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center' }}>No call history found. Start a call!</td></tr>
            ) : (
              calls.map((call) => (
                <tr key={call._id || call.id}>
                  <td>{new Date(call.date || call.createdAt).toLocaleDateString()}</td>
                  <td>{call.scenario?.title || 'Unknown Scenario'}</td>
                  <td>{call.duration ? `${call.duration}s` : 'N/A'}</td>
                  <td>
                    <span className={`${styles.scoreBadge} ${getScoreClass(call.scores?.overall || 0)}`}>
                      {call.scores?.overall || 0}%
                    </span>
                  </td>
                  <td>
                    <button className="btn-secondary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}>
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AgentDashboard;
