import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import Loader from '../components/Loader';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';
import styles from './CompanyDashboard.module.css';

const CompanyDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  
  // Data States
  const [agents, setAgents] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  
  // Modal States
  const [isAgentModalOpen, setAgentModalOpen] = useState(false);
  const [isScenarioModalOpen, setScenarioModalOpen] = useState(false);
  
  // Form States
  const [agentForm, setAgentForm] = useState({ name: '', email: '', password: '' });
  const [scenarioForm, setScenarioForm] = useState({ title: '', description: '', customerPersona: '', difficulty: 'Easy' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [agentsRes, scenariosRes] = await Promise.all([
        axios.get('/agents'),
        axios.get('/scenarios')
      ]);
      setAgents(agentsRes.data);
      setScenarios(scenariosRes.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  // Agent Actions
  const handleCreateAgent = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('/agents', agentForm);
      setAgents([...agents, res.data]);
      setAgentModalOpen(false);
      setAgentForm({ name: '', email: '', password: '' });
      toast.success('Agent created successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create agent');
    }
  };

  const handleDeleteAgent = async (id) => {
    if (!window.confirm('Are you sure you want to delete this agent?')) return;
    try {
      await axios.delete(`/agents/${id}`);
      setAgents(agents.filter(a => a._id !== id && a.id !== id));
      toast.success('Agent deleted');
    } catch (error) {
      toast.error('Failed to delete agent');
    }
  };

  // Scenario Actions
  const handleCreateScenario = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('/scenarios', scenarioForm);
      setScenarios([...scenarios, res.data]);
      setScenarioModalOpen(false);
      setScenarioForm({ title: '', description: '', customerPersona: '', difficulty: 'Easy' });
      toast.success('Scenario created successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create scenario');
    }
  };

  const handleDeleteScenario = async (id) => {
    if (!window.confirm('Are you sure you want to delete this scenario?')) return;
    try {
      await axios.delete(`/scenarios/${id}`);
      setScenarios(scenarios.filter(s => s._id !== id && s.id !== id));
      toast.success('Scenario deleted');
    } catch (error) {
      toast.error('Failed to delete scenario');
    }
  };

  // Computed Stats
  const totalCalls = agents.reduce((sum, agent) => sum + (agent.totalCalls || 0), 0);
  
  // Chart Data format
  const chartData = agents.map(agent => ({
    name: agent.name,
    score: agent.averageScore || 0
  }));

  if (loading) return <Loader fullScreen />;

  return (
    <div className={styles.dashboard}>
      {/* Sidebar */}
      <div className={styles.sidebar}>
        <div 
          className={`${styles.navItem} ${activeTab === 'overview' ? styles.activeNav : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </div>
        <div 
          className={`${styles.navItem} ${activeTab === 'agents' ? styles.activeNav : ''}`}
          onClick={() => setActiveTab('agents')}
        >
          Agents
        </div>
        <div 
          className={`${styles.navItem} ${activeTab === 'scenarios' ? styles.activeNav : ''}`}
          onClick={() => setActiveTab('scenarios')}
        >
          Scenarios
        </div>
      </div>

      {/* Main Content */}
      <div className={styles.mainContent}>
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div>
            <div className={styles.header}>
              <h2>Dashboard Overview</h2>
            </div>
            
            <div className={styles.statsGrid}>
              <StatCard title="Total Agents" value={agents.length} color="primary" />
              <StatCard title="Total Scenarios" value={scenarios.length} color="accent" />
              <StatCard title="Total Calls" value={totalCalls} color="primary" />
            </div>

            <div className={styles.chartContainer}>
              <h3 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Agent Performance</h3>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0a0a0f', borderColor: '#333', borderRadius: '8px' }}
                    itemStyle={{ color: '#06b6d4' }}
                  />
                  <Bar dataKey="score" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* AGENTS TAB */}
        {activeTab === 'agents' && (
          <div>
            <div className={styles.header}>
              <h2>Manage Agents</h2>
              <button className={styles.addBtn} onClick={() => setAgentModalOpen(true)}>
                + Create Agent
              </button>
            </div>

            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Total Calls</th>
                    <th>Avg Score</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.length === 0 ? (
                    <tr><td colSpan="5" style={{ textAlign: 'center' }}>No agents found.</td></tr>
                  ) : (
                    agents.map((agent) => (
                      <tr key={agent._id || agent.id}>
                        <td>{agent.name}</td>
                        <td>{agent.email}</td>
                        <td>{agent.totalCalls || 0}</td>
                        <td>{agent.averageScore ? `${agent.averageScore}%` : 'N/A'}</td>
                        <td>
                          <button className={styles.deleteBtn} onClick={() => handleDeleteAgent(agent._id || agent.id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SCENARIOS TAB */}
        {activeTab === 'scenarios' && (
          <div>
            <div className={styles.header}>
              <h2>Manage Scenarios</h2>
              <button className={styles.addBtn} onClick={() => setScenarioModalOpen(true)}>
                + Create Scenario
              </button>
            </div>

            <div className={styles.scenariosGrid}>
              {scenarios.length === 0 ? (
                <div style={{ color: 'var(--text-secondary)' }}>No scenarios found.</div>
              ) : (
                scenarios.map((scenario) => (
                  <div key={scenario._id || scenario.id} className={styles.scenarioCard}>
                    <div className={styles.scenarioHeader}>
                      <h3>{scenario.title}</h3>
                      <span className={`${styles.badge} ${styles[`badge${scenario.difficulty}`]}`}>
                        {scenario.difficulty}
                      </span>
                    </div>
                    <div className={styles.scenarioPersona}>
                      Persona: {scenario.customerPersona}
                    </div>
                    <p className={styles.scenarioDesc}>{scenario.description}</p>
                    <button className={styles.deleteBtn} onClick={() => handleDeleteScenario(scenario._id || scenario.id)}>
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODALS */}
      <Modal isOpen={isAgentModalOpen} onClose={() => setAgentModalOpen(false)} title="Create New Agent">
        <form onSubmit={handleCreateAgent}>
          <div className="form-group">
            <label>Name</label>
            <input type="text" className="form-input" required 
              value={agentForm.name} onChange={e => setAgentForm({...agentForm, name: e.target.value})} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" className="form-input" required 
              value={agentForm.email} onChange={e => setAgentForm({...agentForm, email: e.target.value})} />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" className="form-input" required 
              value={agentForm.password} onChange={e => setAgentForm({...agentForm, password: e.target.value})} />
          </div>
          <button type="submit" className="btn-primary">Create Agent</button>
        </form>
      </Modal>

      <Modal isOpen={isScenarioModalOpen} onClose={() => setScenarioModalOpen(false)} title="Create New Scenario">
        <form onSubmit={handleCreateScenario}>
          <div className="form-group">
            <label>Title</label>
            <input type="text" className="form-input" required 
              value={scenarioForm.title} onChange={e => setScenarioForm({...scenarioForm, title: e.target.value})} />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea className="form-input" required rows="3"
              value={scenarioForm.description} onChange={e => setScenarioForm({...scenarioForm, description: e.target.value})} />
          </div>
          <div className="form-group">
            <label>Customer Persona</label>
            <input type="text" className="form-input" required 
              value={scenarioForm.customerPersona} onChange={e => setScenarioForm({...scenarioForm, customerPersona: e.target.value})} />
          </div>
          <div className="form-group">
            <label>Difficulty</label>
            <select className="form-input" value={scenarioForm.difficulty} onChange={e => setScenarioForm({...scenarioForm, difficulty: e.target.value})}>
              <option value="Easy" style={{ background: '#0a0a0f' }}>Easy</option>
              <option value="Medium" style={{ background: '#0a0a0f' }}>Medium</option>
              <option value="Hard" style={{ background: '#0a0a0f' }}>Hard</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">Create Scenario</button>
        </form>
      </Modal>
    </div>
  );
};

export default CompanyDashboard;
