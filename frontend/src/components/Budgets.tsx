import React, { useState } from 'react';
import { api } from '../services/api';
import { Plus, Trash2, ShieldAlert, IndianRupee } from 'lucide-react';

interface Budget {
  id: number;
  category: string;
  amount: number;
  start_date: string;
  end_date: string;
}

interface BudgetStatus {
  id: number;
  category: string;
  limit: number;
  spent: number;
  percent: number;
}

interface BudgetsProps {
  budgets: Budget[];
  budgetsStatus: BudgetStatus[];
  onRefresh: () => void;
}

const CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Entertainment',
  'Health & Fitness',
  'Shopping',
  'Rent & Housing',
  'Utilities',
  'Other'
];

export const Budgets: React.FC<BudgetsProps> = ({ budgets, budgetsStatus, onRefresh }) => {
  const [category, setCategory] = useState('Food & Dining');
  const [amount, setAmount] = useState('');
  
  // Default dates covering current month
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(lastDay);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !startDate || !endDate) return;

    try {
      await api.createBudget({
        category,
        amount: parseFloat(amount),
        start_date: startDate,
        end_date: endDate
      });

      setAmount('');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to save budget limit');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this budget?')) return;
    try {
      await api.deleteBudget(id);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to delete budget limit');
    }
  };

  // Associate budgets with their active spend percentage
  const mergedBudgets = budgets.map(b => {
    const status = budgetsStatus.find(s => s.category === b.category) || { spent: 0, percent: 0 };
    return {
      ...b,
      spent: status.spent,
      percent: status.percent
    };
  });

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Budget Planner</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Define thresholds for your categories to restrict spending.</p>
        </div>
      </div>

      <div className="analytics-grid">
        {/* Left Side: Active Budgets with Visual Meters */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.5rem', fontFamily: 'Outfit' }}>Active Spend Targets</h3>
            {mergedBudgets.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '3.5rem' }}>No budgets active. Create a spend target on the right.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {mergedBudgets.map((b) => {
                  const percent = Math.min(100, b.percent);
                  const isOver = b.spent >= b.amount;
                  const progressClass = percent >= 90 ? 'danger' : percent >= 75 ? 'warning' : 'normal';

                  return (
                    <div key={b.id} className="glass-card" style={{ padding: '1.25rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <div>
                          <h4 style={{ fontSize: '1.1rem', fontWeight: 600 }}>{b.category}</h4>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Period: {b.start_date} to {b.end_date}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Spent: </span>
                            <strong style={{ color: isOver ? 'var(--danger)' : 'var(--text-primary)' }}>
                              ₹{b.spent.toFixed(2)}
                            </strong>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}> / ₹{b.amount.toFixed(0)}</span>
                          </div>
                          <button className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--danger)', border: 'none', background: 'transparent' }} onClick={() => handleDelete(b.id)}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="budget-bar-bg" style={{ height: '12px' }}>
                        <div 
                          className={`budget-bar-fill ${progressClass}`} 
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>

                      {/* Status Warnings */}
                      {percent >= 75 && (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          marginTop: '0.75rem',
                          fontSize: '0.8rem',
                          color: percent >= 90 ? 'var(--danger)' : 'var(--warning)'
                        }}>
                          <ShieldAlert size={14} />
                          <span>
                            {percent >= 90 
                              ? `Critical: You've consumed ${percent.toFixed(0)}% of this budget.` 
                              : `Warning: You've consumed ${percent.toFixed(0)}% of this budget. Limit your spending.`}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Setup form */}
        <div>
          <div className="glass-card" style={{ position: 'sticky', top: '1.5rem' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center', fontFamily: 'Outfit' }}>
              <Plus size={20} />
              Set Spend Target
            </h3>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select 
                  className="form-select" 
                  value={category} 
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Limit Amount (₹)</label>
                <div style={{ position: 'relative' }}>
                  <IndianRupee style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={16} />
                  <input 
                    type="number" 
                    className="form-input" 
                    placeholder="e.g. 500"
                    style={{ width: '100%', paddingLeft: '2.25rem' }}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required 
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required 
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Date</label>
                <input 
                  type="date" 
                  className="form-input" 
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required 
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
                Create Spend Limit
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
