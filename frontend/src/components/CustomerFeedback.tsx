import React, { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';

export const CustomerFeedback: React.FC = () => {
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (feedback.trim()) {
      // In a real app, send to API here
      console.log('Feedback submitted:', feedback);
      setSubmitted(true);
      setFeedback('');
      setTimeout(() => setSubmitted(false), 3000);
    }
  };

  return (
    <div className="view-container animate-fade-in">
      <header className="view-header">
        <div>
          <h2>Customer Feedback</h2>
          <p className="subtitle">We value your thoughts and suggestions</p>
        </div>
        <div className="header-icon-bg">
          <MessageSquare size={24} color="var(--primary)" />
        </div>
      </header>

      <div className="card glass-card">
        <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>Share Your Experience</h3>
        {submitted ? (
          <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '0.5rem', marginBottom: '1rem' }}>
            Thank you for your feedback! We appreciate your input.
          </div>
        ) : null}
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="input-group">
            <label htmlFor="feedback">How can we improve Budget Tracker?</label>
            <textarea
              id="feedback"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Tell us what you love or what could be better..."
              style={{
                width: '100%',
                minHeight: '150px',
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--bg-primary)',
                border: '1px solid var(--border)',
                borderRadius: '0.5rem',
                color: 'var(--text-primary)',
                resize: 'vertical',
                fontFamily: 'inherit',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
              required
            />
          </div>
          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Send size={16} />
            Submit Feedback
          </button>
        </form>
      </div>
    </div>
  );
};
