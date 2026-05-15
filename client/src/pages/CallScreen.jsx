import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import * as THREE from 'three';
import { useAuth } from '../context/AuthContext';
import styles from './CallScreen.module.css';
import 'regenerator-runtime/runtime';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';

const CallScreen = () => {
  const { scenarioId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();

  // State Management
  const [scenario, setScenario] = useState(null);
  const [callStatus, setCallStatus] = useState('idle'); // idle | starting | listening | thinking | speaking | ended
  const [sessionId, setSessionId] = useState(null);
  const [transcriptLog, setTranscriptLog] = useState([]);
  const [conversationHistory, setConversationHistory] = useState([]);
  const [scores, setScores] = useState(null);
  const [timer, setTimer] = useState(0);

  // Refs
  const canvasRef = useRef(null);
  const chatContainerRef = useRef(null);
  const timerRef = useRef(null);
  const isComponentMounted = useRef(true);

  // react-speech-recognition
  const {
    transcript: currentTranscript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition
  } = useSpeechRecognition();

  // Refs for closures
  const stateRef = useRef({ sessionId, conversationHistory, transcriptLog, callStatus });
  useEffect(() => {
    stateRef.current = { sessionId, conversationHistory, transcriptLog, callStatus };
  }, [sessionId, conversationHistory, transcriptLog, callStatus]);

  // Fetch Scenario Details
  useEffect(() => {
    const fetchScenario = async () => {
      try {
        const res = await axios.get('/scenarios');
        const found = res.data.find(s => s._id === scenarioId);
        if (found) setScenario(found);
        else toast.error('Scenario not found');
      } catch (err) {
        toast.error('Failed to load scenario details');
      }
    };
    fetchScenario();
  }, [scenarioId]);

  // Setup Three.js Background
  useEffect(() => {
    if (!canvasRef.current) return;
    
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, alpha: true });
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.position.z = 30;

    const particlesGeometry = new THREE.BufferGeometry();
    const particlesCount = 700;
    const posArray = new Float32Array(particlesCount * 3);
    
    for(let i = 0; i < particlesCount * 3; i++) {
      posArray[i] = (Math.random() - 0.5) * 100;
    }
    
    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const particlesMaterial = new THREE.PointsMaterial({
      size: 0.1,
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.8
    });
    
    const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particlesMesh);

    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      particlesMesh.rotation.y += 0.0005; 
      renderer.render(scene, camera);
    };
    
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
      particlesGeometry.dispose();
      particlesMaterial.dispose();
    };
  }, []);

  // Cleanup Speech & Timer on Unmount
  useEffect(() => {
    return () => {
      isComponentMounted.current = false;
      window.speechSynthesis.cancel();
      SpeechRecognition.stopListening();
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Scroll Chat to Bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [transcriptLog, currentTranscript]);

  // Handle End of Speech (Library listens for pauses)
  useEffect(() => {
    // If the library stops listening naturally AND we have a transcript AND we're supposed to be listening
    if (!listening && callStatus === 'listening') {
      if (currentTranscript.trim()) {
        handleAgentMessage(currentTranscript);
      } else {
        // If it stopped due to silence timeout, just ping it to start again
        SpeechRecognition.startListening({ continuous: false });
      }
    }
  }, [listening, currentTranscript, callStatus]);

  // Text-to-Speech
  const speak = (text, onEnd) => {
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    const setVoiceAndSpeak = () => {
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v => 
        v.lang === 'en-US' && v.name.includes('Google')
      ) || voices.find(v => v.lang === 'en-US') || voices[0];
      
      utterance.voice = preferred;
      utterance.rate = 1.15;
      utterance.pitch = 1.2;
      utterance.volume = 1.0;
      utterance.onend = () => {
        if (isComponentMounted.current && onEnd) onEnd();
      };
      utterance.onerror = (e) => {
        console.log('TTS error:', e);
        if (isComponentMounted.current && onEnd) onEnd();
      };
      
      window.speechSynthesis.speak(utterance);
    };
    
    if (window.speechSynthesis.getVoices().length > 0) {
      setVoiceAndSpeak();
    } else {
      window.speechSynthesis.onvoiceschanged = setVoiceAndSpeak;
    }
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // --- API Calls & Flow ---

  const startCall = async () => {
    if (!scenario) return;
    try {
      setCallStatus('starting');
      resetTranscript();
      
      const res = await axios.post('/calls/start', { scenarioId });
      setSessionId(res.data.sessionId);
      
      // Start Timer
      setTimer(0);
      timerRef.current = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);

      const openingLine = res.data.openingLine || scenario.customerPersona || "Hello, I'm calling about my account.";
      
      setTranscriptLog([{ role: 'customer', message: openingLine }]);
      setConversationHistory([{ role: 'assistant', content: openingLine }]);

      setCallStatus('speaking');

      speak(openingLine, () => {
        if (isComponentMounted.current) {
          setCallStatus('listening');
          SpeechRecognition.startListening({ continuous: false });
        }
      });

    } catch (err) {
      toast.error('Failed to start call');
      setCallStatus('idle');
    }
  };

  const handleAgentMessage = async (agentMessage) => {
    const { sessionId: currentSessionId, conversationHistory: currentHistory, transcriptLog: currentTranscriptLog } = stateRef.current;
    
    if (!agentMessage.trim() || !currentSessionId) return;
    
    setCallStatus('thinking');
    SpeechRecognition.stopListening();
    resetTranscript();

    const newTranscript = [...currentTranscriptLog, { role: 'agent', message: agentMessage }];
    const newHistory = [...currentHistory, { role: 'user', content: agentMessage }];
    
    setTranscriptLog(newTranscript);
    setConversationHistory(newHistory);

    try {
      const res = await axios.post('/calls/message', {
        sessionId: currentSessionId,
        agentMessage,
        conversationHistory: newHistory
      });

      const customerResponse = res.data.customerResponse || "I see. Could you explain more?";
      
      setTranscriptLog([...newTranscript, { role: 'customer', message: customerResponse }]);
      setConversationHistory([...newHistory, { role: 'assistant', content: customerResponse }]);

      setCallStatus('speaking');
      speak(customerResponse, () => {
        if (isComponentMounted.current) {
          setCallStatus('listening');
          SpeechRecognition.startListening({ continuous: false });
        }
      });

    } catch (err) {
      toast.error('Failed to send message');
      setCallStatus('listening');
      SpeechRecognition.startListening({ continuous: false });
    }
  };

  const endCall = async () => {
    try {
      window.speechSynthesis.cancel();
      SpeechRecognition.stopListening();
      clearInterval(timerRef.current);
      
      setCallStatus('ending');
      
      if (!sessionId) {
        toast.error('Call was not started properly');
        return;
      }
      
      const localToken = localStorage.getItem('token') || token;
      
      const res = await axios.post(
        'http://localhost:5000/api/calls/end',
        { 
          sessionId: sessionId,
          duration: timer 
        },
        { 
          headers: { 
            Authorization: `Bearer ${localToken}` 
          } 
        }
      );
      
      setScores(res.data.scores);
      setCallStatus('ended');
      
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to end call');
      setCallStatus('ended');
    }
  };

  // --- Rendering Helpers ---

  const getStatusText = () => {
    switch(callStatus) {
      case 'idle': return 'Waiting...';
      case 'starting': return 'Starting Call...';
      case 'listening': return 'Listening...';
      case 'thinking': return 'AI Thinking...';
      case 'speaking': return 'AI Speaking...';
      case 'ending': return 'Ending Call...';
      case 'ended': return 'Call Ended';
      default: return '';
    }
  };

  const getScoreClass = (val) => {
    if (val >= 8) return styles.high;
    if (val >= 5) return styles.med;
    return styles.low;
  };

  return (
    <div className={styles.container}>
      {!browserSupportsSpeechRecognition && (
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '100%', 
          background: '#ef4444', color: 'white', textAlign: 'center', 
          padding: '10px', zIndex: 1000, fontWeight: 'bold'
        }}>
          Please open this app in Google Chrome for voice features to work
        </div>
      )}

      <canvas ref={canvasRef} className={styles.canvasContainer}></canvas>

      <div className={styles.leftPanel}>
        <div className={styles.scenarioInfo}>
          <div className={styles.scenarioTitleRow}>
            <h2>{scenario?.title || 'Loading Scenario...'}</h2>
            {scenario && (
              <span className={`${styles.statusIndicator} ${styles[callStatus]}`}>
                {getStatusText()}
              </span>
            )}
          </div>
          <p className={styles.scenarioDesc}>{scenario?.description}</p>
        </div>

        <div className={styles.avatarSection}>
          <div className={`${styles.avatarOrb} ${styles[callStatus]}`}></div>
          <div className={styles.avatarLabel}>AI Customer</div>
        </div>

        <div className={styles.controlsSection}>
          <div className={styles.timer}>{formatTimer(timer)}</div>
          
          {callStatus === 'idle' ? (
            <button className={`${styles.actionBtn} ${styles.startBtn}`} onClick={startCall}>
              Start Call
            </button>
          ) : callStatus !== 'ended' ? (
            <button className={`${styles.actionBtn} ${styles.endBtn}`} onClick={endCall}>
              End Call
            </button>
          ) : (
            <button className={`${styles.actionBtn} ${styles.startBtn}`} onClick={() => navigate('/agent/dashboard')}>
              Back to Dashboard
            </button>
          )}
        </div>
      </div>

      <div className={styles.rightPanel}>
        <div className={styles.chatContainer} ref={chatContainerRef}>
          {transcriptLog.map((msg, idx) => (
            <div key={idx} className={`${styles.messageWrapper} ${styles[msg.role]}`}>
              <span className={styles.roleLabel}>{msg.role === 'agent' ? 'You' : 'Customer'}</span>
              <div className={styles.messageBubble}>
                {msg.message}
              </div>
            </div>
          ))}
          {currentTranscript && (
            <div className={`${styles.messageWrapper} ${styles.agent}`}>
              <span className={styles.roleLabel}>You</span>
              <div className={styles.messageBubble} style={{ opacity: 0.7 }}>
                {currentTranscript}...
              </div>
            </div>
          )}
        </div>

        <div className={styles.micArea}>
          <div className={`${styles.micIconBtn} ${callStatus !== 'idle' && callStatus !== 'ended' ? styles.active : ''}`}>
            🎤
          </div>
          <div className={styles.liveTranscript}>
            {callStatus === 'idle' || callStatus === 'ended' ? (
              <span className={styles.hintText}>Microphone inactive</span>
            ) : callStatus === 'thinking' ? (
              <span className={styles.hintText}>AI is thinking...</span>
            ) : callStatus === 'speaking' ? (
              <span className={styles.hintText}>AI is speaking...</span>
            ) : (
              currentTranscript || 'Listening...' 
            )}
          </div>
        </div>
      </div>

      {callStatus === 'ended' && scores && (
        <div className={styles.scoreOverlay}>
          <div className={styles.scoreModal}>
            <h2>Call Analysis</h2>
            
            <div className={styles.scoreRow}>
               <span className={styles.scoreLabel}>Communication</span>
               <span className={`${styles.scoreValue} ${getScoreClass(scores.communication)}`}>
                 {scores.communication}/10
               </span>
            </div>
            
            <div className={styles.scoreRow}>
               <span className={styles.scoreLabel}>Objection Handling</span>
               <span className={`${styles.scoreValue} ${getScoreClass(scores.objectionHandling)}`}>
                 {scores.objectionHandling}/10
               </span>
            </div>
            
            <div className={styles.scoreRow}>
               <span className={styles.scoreLabel}>Sentiment Control</span>
               <span className={`${styles.scoreValue} ${getScoreClass(scores.sentimentControl)}`}>
                 {scores.sentimentControl}/10
               </span>
            </div>
            
            <div className={`${styles.scoreRow} ${styles.overallRow}`}>
               <span className={styles.scoreLabel}>Overall Score</span>
               <span className={`${styles.scoreValue} ${getScoreClass(scores.overall)}`}>
                 {scores.overall}/10
               </span>
            </div>

            <p className={styles.feedbackText}>"{scores.feedback}"</p>

            <div className={styles.modalActions}>
              <button 
                className={`${styles.actionBtn} ${styles.startBtn}`}
                onClick={() => {
                  setCallStatus('idle');
                  setTranscriptLog([]);
                  setConversationHistory([]);
                  setTimer(0);
                  setScores(null);
                  resetTranscript();
                }}
              >
                Try Again
              </button>
              <button 
                className={`${styles.actionBtn} ${styles.endBtn}`} style={{border: '1px solid #a1a1aa', color: '#fff', background: 'transparent'}}
                onClick={() => navigate('/agent/dashboard')}
              >
                Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CallScreen;
