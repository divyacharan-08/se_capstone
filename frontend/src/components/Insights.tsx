import React, { useState } from 'react';
import { api } from '../services/api';
import { Brain, RefreshCw, TrendingUp, AlertTriangle, Lightbulb } from 'lucide-react';

interface AIInsight {
  id: number;
  type: string; // 'forecast', 'anomaly', 'suggestion'
  content: string;
}

interface InsightsProps {
  insights: AIInsight[];
  onRefresh: () => void;
}

export const Insights: React.FC<InsightsProps> = ({ insights, onRefresh }) => {
  const [isRetraining, setIsRetraining] = useState(false);
  const [retrainMsg, setRetrainMsg] = useState('');

  const handleRetrain = async () => {
    setIsRetraining(true);
    setRetrainMsg('');
    try {
      const res = await api.retrainModel();
      setRetrainMsg(res.message || 'AI model updated successfully.');
      onRefresh();
    } catch (err: any) {
      setRetrainMsg(err.message || 'Retraining failed.');
    } finally {
      setIsRetraining(false);
    }
  };

  // Group insights by type
  const anomalies = insights.filter(i => i.type === 'anomaly');
  const forecasts = insights.filter(i => i.type === 'forecast');
  const suggestions = insights.filter(i => i.type === 'suggestion');

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Insights Hub</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>AI Diagnostics & Predictive Modeling for your financial habits.</p>
        </div>
        <button 
          className="btn btn-secondary" 
          onClick={handleRetrain} 
          disabled={isRetraining}
          style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
        >
          <RefreshCw size={16} className={isRetraining ? 'animate-spin' : ''} />
          {isRetraining ? 'Training Classifier...' : 'Retrain AI Model'}
        </button>
      </div>

      {retrainMsg && (
        <div style={{
          background: 'rgba(99, 102, 241, 0.1)',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          color: 'var(--text-primary)',
          padding: '1rem',
          borderRadius: '12px',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          fontSize: '0.9rem'
        }}>
          <Brain size={18} color="#818cf8" />
          <span>{retrainMsg}</span>
        </div>
      )}

      <div className="analytics-grid">
        {/* Left Side: Forecasting & Saving Recommendations */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Spend Predictions Card */}
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'Outfit' }}>
              <TrendingUp size={22} color="var(--accent-secondary)" />
              Spending Forecast
            </h3>
            {forecasts.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>Add at least 5 expenses to build forecasting predictions.</p>
            ) : (
              forecasts.map((f, idx) => (
                <div key={idx} className="glass-card insight-card forecast" style={{ padding: '1.25rem' }}>
                  <div className="insight-header forecast">
                    <TrendingUp size={16} />
                    <span>30-Day Trend Extrapolation</span>
                  </div>
                  <div className="insight-body" style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>
                    {f.content}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Saving suggestions */}
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'Outfit' }}>
              <Lightbulb size={22} color="var(--success)" />
              Saving Recommendations
            </h3>
            {suggestions.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No recommendations available yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {suggestions.map((s, idx) => (
                  <div key={idx} className="glass-card insight-card suggestion" style={{ padding: '1rem' }}>
                    <div className="insight-header suggestion">
                      <Lightbulb size={16} />
                      <span>Advice Module</span>
                    </div>
                    <div className="insight-body">{s.content}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Anomalies & Spikes */}
        <div>
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontFamily: 'Outfit' }}>
              <AlertTriangle size={22} color="var(--danger)" />
              Anomalies & Spikes
            </h3>
            {anomalies.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>
                Great! No unusual spending patterns detected. All categories are within standard deviations.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {anomalies.map((a, idx) => (
                  <div key={idx} className="glass-card insight-card anomaly" style={{ padding: '1rem' }}>
                    <div className="insight-header anomaly">
                      <AlertTriangle size={16} />
                      <span>Statistical Spurt detected</span>
                    </div>
                    <div className="insight-body">{a.content}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
