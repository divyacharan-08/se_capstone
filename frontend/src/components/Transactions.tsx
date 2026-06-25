import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { Search, Plus, Trash2, Edit2, Calendar, IndianRupee, Tag, Sparkles } from 'lucide-react';

interface Expense {
  id: number;
  amount: number;
  description: string;
  category: string;
  date: string;
}

interface TransactionsProps {
  expenses: Expense[];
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

export const Transactions: React.FC<TransactionsProps> = ({ expenses, onRefresh }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  
  // Form States
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food & Dining');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [editId, setEditId] = useState<number | null>(null);
  
  // AI Prediction States
  const [aiPrediction, setAiPrediction] = useState<{ category: string; confidence: number } | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const typingTimeoutRef = useRef<any>(null);

  // Trigger AI categorization predictions on typing description
  useEffect(() => {
    if (!description.trim() || description.length < 3) {
      setAiPrediction(null);
      return;
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    setIsPredicting(true);
    typingTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await api.predictCategory(description);
        setAiPrediction({ category: res.category, confidence: res.confidence });
      } catch (err) {
        console.error('Failed to predict category:', err);
      } finally {
        setIsPredicting(false);
      }
    }, 450); // 450ms debounce

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [description]);

  const handleApplyAiCategory = () => {
    if (aiPrediction) {
      setCategory(aiPrediction.category);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !amount || !date) return;

    try {
      const payload = {
        amount: parseFloat(amount),
        description,
        category,
        date
      };

      if (editId !== null) {
        await api.updateExpense(editId, payload);
        setEditId(null);
      } else {
        await api.createExpense(payload);
      }

      // Reset form
      setDescription('');
      setAmount('');
      setCategory('Food & Dining');
      setDate(new Date().toISOString().split('T')[0]);
      setAiPrediction(null);
      
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to save transaction');
    }
  };

  const handleEditClick = (tx: Expense) => {
    setEditId(tx.id);
    setDescription(tx.description);
    setAmount(tx.amount.toString());
    setCategory(tx.category);
    setDate(tx.date);
  };

  const handleDeleteClick = async (id: number) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    try {
      await api.deleteExpense(id);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to delete expense');
    }
  };

  const handleCancelEdit = () => {
    setEditId(null);
    setDescription('');
    setAmount('');
    setCategory('Food & Dining');
    setDate(new Date().toISOString().split('T')[0]);
    setAiPrediction(null);
  };

  // Filtering Logic
  const filteredExpenses = expenses.filter(tx => {
    const matchesSearch = tx.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          tx.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategoryFilter === 'All' || tx.category === selectedCategoryFilter;
    return matchesSearch && matchesCategory;
  });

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

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Expenses Ledger</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>View, search, or add expenses with real-time AI classification.</p>
        </div>
      </div>

      <div className="analytics-grid">
        {/* Left Side: Ledger Entries */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-card" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Search */}
            <div style={{ flex: 1, position: 'relative', minWidth: '200px' }}>
              <Search style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={18} />
              <input 
                type="text" 
                placeholder="Search description or category..." 
                className="form-input" 
                style={{ width: '100%', paddingLeft: '2.5rem' }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            {/* Category Filter */}
            <select 
              className="form-select" 
              value={selectedCategoryFilter} 
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              style={{ minWidth: '150px' }}
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="glass-card">
            {filteredExpenses.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '3rem' }}>No matching expenses found.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="transaction-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.map((tx) => (
                      <tr key={tx.id}>
                        <td style={{ fontWeight: 500 }}>{tx.description}</td>
                        <td>
                          <span className={`category-tag ${getCategoryClass(tx.category)}`}>
                            {tx.category}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{tx.date}</td>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          -₹{tx.amount.toFixed(2)}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button className="btn btn-secondary" style={{ padding: '0.4rem' }} onClick={() => handleEditClick(tx)}>
                              <Edit2 size={14} />
                            </button>
                            <button className="btn btn-secondary" style={{ padding: '0.4rem', color: 'var(--danger)' }} onClick={() => handleDeleteClick(tx.id)}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Add / Edit form */}
        <div>
          <div className="glass-card" style={{ position: 'sticky', top: '1.5rem' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', alignItems: 'center', fontFamily: 'Outfit' }}>
              {editId !== null ? <Edit2 size={20} /> : <Plus size={20} />}
              {editId !== null ? 'Modify Expense' : 'Log Transaction'}
            </h3>

            <form onSubmit={handleFormSubmit}>
              <div className="form-group">
                <label className="form-label">Description</label>
                <div style={{ position: 'relative' }}>
                  <Tag style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={16} />
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. Starbucks Latte"
                    style={{ width: '100%', paddingLeft: '2.25rem' }}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required 
                  />
                </div>
              </div>

              {/* AI Prediction Bubble */}
              {(isPredicting || aiPrediction) && (
                <div style={{
                  background: 'rgba(99, 102, 241, 0.08)',
                  border: '1px solid rgba(99, 102, 241, 0.25)',
                  borderRadius: '12px',
                  padding: '0.75rem',
                  marginBottom: '1rem',
                  fontSize: '0.8rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  animation: 'fadeIn 0.3s ease'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Sparkles size={14} color="#818cf8" />
                    {isPredicting ? (
                      <span style={{ color: 'var(--text-secondary)' }}>AI analyzing description...</span>
                    ) : (
                      <span>
                        AI suggests: <strong style={{ color: '#818cf8' }}>{aiPrediction?.category}</strong> 
                        <span style={{ color: 'var(--text-secondary)' }}> ({Math.round((aiPrediction?.confidence || 0) * 100)}%)</span>
                      </span>
                    )}
                  </div>
                  {!isPredicting && aiPrediction && category !== aiPrediction.category && (
                    <button 
                      type="button" 
                      onClick={handleApplyAiCategory}
                      style={{
                        background: '#6366f1',
                        border: 'none',
                        color: 'white',
                        padding: '0.25rem 0.6rem',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.75rem',
                        fontWeight: '600'
                      }}
                    >
                      Apply
                    </button>
                  )}
                </div>
              )}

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
                <label className="form-label">Amount (₹)</label>
                <div style={{ position: 'relative' }}>
                  <IndianRupee style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={16} />
                  <input 
                    type="number" 
                    step="0.01" 
                    className="form-input" 
                    placeholder="0.00"
                    style={{ width: '100%', paddingLeft: '2.25rem' }}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required 
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Date</label>
                <div style={{ position: 'relative' }}>
                  <Calendar style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} size={16} />
                  <input 
                    type="date" 
                    className="form-input" 
                    style={{ width: '100%', paddingLeft: '2.25rem' }}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required 
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  {editId !== null ? 'Save Changes' : 'Record Expense'}
                </button>
                {editId !== null && (
                  <button type="button" className="btn btn-secondary" onClick={handleCancelEdit}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
