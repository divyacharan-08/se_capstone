import React, { useState } from 'react';
import { api } from '../services/api';
import { ShieldCheck, UserPlus, LogIn, Lock, Mail, User } from 'lucide-react';

interface AuthProps {
  onLoginSuccess: () => void;
}

export const Auth: React.FC<AuthProps> = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  
  // Input fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Status states
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      if (isLogin) {
        await api.login(username, password);
        onLoginSuccess();
      } else {
        await api.register(username, email, password);
        // Automatically switch to login tab and fill username
        setIsLogin(true);
        setPassword('');
        setErrorMsg('Registration successful! Please log in now.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please check inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="glass-card auth-card">
        <div className="auth-header">
          <div style={{
            background: 'var(--accent-gradient)',
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            margin: '0 auto 1rem',
            boxShadow: '0 0 20px rgba(99, 102, 241, 0.4)'
          }}>
            <ShieldCheck size={28} />
          </div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: '1.75rem' }}>
            {isLogin ? 'Smart Finance Portal' : 'Register Account'}
          </h2>
          <p className="auth-subtitle">
            {isLogin ? 'Access your AI expense companion' : 'Start tracking details intelligently'}
          </p>
        </div>

        {errorMsg && (
          <div style={{
            background: errorMsg.includes('successful') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            border: `1px solid ${errorMsg.includes('successful') ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
            color: errorMsg.includes('successful') ? '#34d399' : '#f87171',
            padding: '0.75rem 1rem',
            borderRadius: '12px',
            marginBottom: '1.25rem',
            fontSize: '0.85rem',
            textAlign: 'center'
          }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <div style={{ position: 'relative' }}>
              <User style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={16} />
              <input 
                type="text" 
                className="form-input" 
                placeholder="demo_user"
                style={{ width: '100%', paddingLeft: '2.25rem' }}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          {!isLogin && (
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={16} />
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="demo@example.com"
                  style={{ width: '100%', paddingLeft: '2.25rem' }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={16} />
              <input 
                type="password" 
                className="form-input" 
                placeholder="••••••••"
                style={{ width: '100%', paddingLeft: '2.25rem' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '1rem', display: 'flex', gap: '0.5rem' }}
            disabled={loading}
          >
            {isLogin ? <LogIn size={18} /> : <UserPlus size={18} />}
            {loading ? 'Processing credentials...' : isLogin ? 'Authenticate Portal' : 'Register Profile'}
          </button>
        </form>

        {isLogin && (
          <div style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px dashed var(--glass-border)',
            borderRadius: '12px',
            padding: '0.75rem',
            marginTop: '1.25rem',
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
            textAlign: 'center'
          }}>
            🔑 Demo Login: <strong>demo_user</strong> / <strong>demo1234</strong>
          </div>
        )}

        <div className="auth-toggle" onClick={() => { setIsLogin(!isLogin); setErrorMsg(''); }}>
          {isLogin ? (
            <span>New user? Register profile here</span>
          ) : (
            <span>Existing user? Authenticate portal here</span>
          )}
        </div>
      </div>
    </div>
  );
};
