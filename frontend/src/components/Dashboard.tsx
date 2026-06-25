import React, { useState, useEffect } from 'react';
import { IndianRupee, ArrowDownRight, Activity } from 'lucide-react';

interface Expense {
  id: number;
  amount: number;
  description: string;
  category: string;
  date: string;
}

interface BudgetStatus {
  id: number;
  category: string;
  limit: number;
  spent: number;
  percent: number;
}



interface DashboardProps {
  data: {
    total_income: number;
    total_expenses: number;
    balance: number;
    recent_transactions: Expense[];
    budgets_status: BudgetStatus[];
    insights: any[];
  };
  setActiveTab: (tab: string) => void;
  onUpdateIncome: (income: number) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ data, setActiveTab, onUpdateIncome }) => {
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [incomeValue, setIncomeValue] = useState(data.total_income.toString());

  useEffect(() => {
    setIncomeValue(data.total_income.toString());
  }, [data.total_income]);

  const handleSaveIncome = () => {
    const val = parseFloat(incomeValue);
    if (!isNaN(val) && val >= 0) {
      onUpdateIncome(val);
      setIsEditingIncome(false);
    } else {
      alert('Please enter a valid positive number');
    }
  };
  const getCategoryClass = (category: string) => {
    switch (category) {
      case 'Food & Dining': return 'tag-food';
      case 'Transportation': return 'tag-transport';
      case 'Entertainment': return 'tag-ent';
      case 'Health & Fitness': return 'tag-health';
      case 'Shopping': return 'tag-shopping';
      case 'Rent & Housing': return 'tag-rent';
      case 'Utilities': return 'tag-utilities';
      default: return 'tag-other';
    }
  };

  // Group total expenses by category for SVG chart
  const categoriesMap: Record<string, number> = {};
  data.recent_transactions.forEach(tx => {
    categoriesMap[tx.category] = (categoriesMap[tx.category] || 0) + tx.amount;
  });

  const categoryEntries = Object.entries(categoriesMap);
  const totalCatSum = categoryEntries.reduce((sum, [_, amt]) => sum + amt, 0);

  // SVG Donut Calculations
  let accumulatedPercent = 0;
  const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#06b6d4'];
  const svgSlices = categoryEntries.map(([cat, amt], idx) => {
    const pct = totalCatSum > 0 ? amt / totalCatSum : 0;
    const startAngle = accumulatedPercent * 360;
    accumulatedPercent += pct;
    const endAngle = accumulatedPercent * 360;
    
    // Draw SVG arc/slice
    const x1 = 50 + 40 * Math.cos((startAngle - 90) * Math.PI / 180);
    const y1 = 50 + 40 * Math.sin((startAngle - 90) * Math.PI / 180);
    const x2 = 50 + 40 * Math.cos((endAngle - 90) * Math.PI / 180);
    const y2 = 50 + 40 * Math.sin((endAngle - 90) * Math.PI / 180);
    
    const largeArc = pct > 0.5 ? 1 : 0;
    const pathData = `M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`;
    
    return {
      category: cat,
      amount: amt,
      path: pathData,
      color: colors[idx % colors.length],
      percent: (pct * 100).toFixed(1)
    };
  });

  // Fetch highest priority insight (e.g. anomaly or recommendation)
  const topInsight = data.insights.find(i => i.type === 'anomaly') || data.insights[0];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Financial Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Welcome back! Here is your AI financial diagnostic.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setActiveTab('transactions')}>
          + Add Expense
        </button>
      </div>

      {/* Grid of Key Metrics */}
      <div className="dashboard-grid">
        {isEditingIncome ? (
          <div className="glass-card metric-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="metric-label">Monthly Income</span>
              <span 
                style={{ fontSize: '0.75rem', color: 'var(--text-muted)', cursor: 'pointer' }}
                onClick={() => setIsEditingIncome(false)}
              >
                Cancel
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', marginBottom: '0.5rem', alignItems: 'center' }}>
              <input
                type="number"
                className="form-input"
                value={incomeValue}
                onChange={(e) => setIncomeValue(e.target.value)}
                style={{ flex: 1, padding: '0.4rem 0.6rem', fontSize: '0.9rem', minWidth: '0' }}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveIncome();
                }}
              />
              <button 
                className="btn btn-primary" 
                style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
                onClick={handleSaveIncome}
              >
                Save
              </button>
            </div>
            <div className="metric-footer">Press Enter to save</div>
          </div>
        ) : (
          <div className="glass-card metric-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="metric-label">Monthly Income</span>
              <span 
                style={{ fontSize: '0.75rem', color: '#818cf8', cursor: 'pointer', fontWeight: 600 }}
                onClick={() => setIsEditingIncome(true)}
              >
                Edit
              </span>
            </div>
            <div className="metric-value income">₹{data.total_income.toFixed(2)}</div>
            <div className="metric-footer">Fixed monthly deposits</div>
          </div>
        )}

        <div className="glass-card metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-label">Total Expenses</span>
            <ArrowDownRight size={20} color="var(--danger)" />
          </div>
          <div className="metric-value expense">₹{data.total_expenses.toFixed(2)}</div>
          <div className="metric-footer">Accumulated this cycle</div>
        </div>

        <div className="glass-card metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-label">Net Balance</span>
            <IndianRupee size={20} color="var(--accent-primary)" />
          </div>
          <div className="metric-value balance">₹{data.balance.toFixed(2)}</div>
          <div className="metric-footer">Remaining cash reserves</div>
        </div>
      </div>

      {/* Analytics Layout */}
      <div className="analytics-grid" style={{ marginBottom: '2rem' }}>
        {/* Left Side: Recent Transactions & AI Alert */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {topInsight && (
            <div className={`glass-card insight-card ${topInsight.type}`} style={{ padding: '1.25rem' }}>
              <div className={`insight-header ${topInsight.type}`}>
                <Activity size={18} />
                <span>AI Insight ({topInsight.type.toUpperCase()})</span>
              </div>
              <div className="insight-body">{topInsight.content}</div>
            </div>
          )}

          <div className="glass-card" style={{ flex: 1 }}>
            <h3 style={{ marginBottom: '1.25rem', fontFamily: 'Outfit' }}>Recent Activity</h3>
            {data.recent_transactions.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No recent expenses. Click "+ Add Expense" to start.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="transaction-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent_transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td style={{ fontWeight: 500 }}>{tx.description}</td>
                        <td>
                          <span className={`category-tag ${getCategoryClass(tx.category)}`}>
                            {tx.category}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{tx.date}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)' }}>
                          -₹{tx.amount.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Budget tracking & category breakdown */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Budget progress indicators */}
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontFamily: 'Outfit' }}>Budget Allocations</h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }} onClick={() => setActiveTab('budgets')}>
                Manage
              </span>
            </div>
            {data.budgets_status.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '1rem' }}>No budgets set.</p>
            ) : (
              data.budgets_status.slice(0, 3).map((b) => {
                const isOver = b.spent >= b.limit;
                const percent = Math.min(100, b.percent);
                const progressClass = percent >= 90 ? 'danger' : percent >= 75 ? 'warning' : 'normal';
                return (
                  <div key={b.id} className="budget-item">
                    <div className="budget-info">
                      <span style={{ fontWeight: 500 }}>{b.category}</span>
                      <span style={{ color: isOver ? 'var(--danger)' : 'var(--text-secondary)' }}>
                        ₹{b.spent.toFixed(0)} / ₹{b.limit.toFixed(0)}
                      </span>
                    </div>
                    <div className="budget-bar-bg">
                      <div 
                        className={`budget-bar-fill ${progressClass}`} 
                        style={{ width: `${percent}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* SVG Category breakdown */}
          <div className="glass-card">
            <h3 style={{ marginBottom: '1rem', fontFamily: 'Outfit' }}>Category Breakdown</h3>
            {categoryEntries.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>Add transactions to see breakdown.</p>
            ) : (
              <div>
                <div className="chart-container">
                  <svg viewBox="0 0 100 100" width="160" height="160">
                    {svgSlices.map((slice, i) => (
                      <path 
                        key={i} 
                        d={slice.path} 
                        fill={slice.color} 
                        stroke="var(--bg-secondary)" 
                        strokeWidth="0.5"
                      />
                    ))}
                    {/* Center cutout to make it a donut chart */}
                    <circle cx="50" cy="50" r="24" fill="var(--bg-secondary)" />
                  </svg>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem', marginTop: '1rem' }}>
                  {svgSlices.map((slice, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: slice.color }}></div>
                      <span style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {slice.category} ({slice.percent}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
