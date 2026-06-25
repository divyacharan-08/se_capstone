import React, { useState, useEffect } from 'react';
import { api, getAuthToken, clearAuthToken } from './services/api';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { Transactions } from './components/Transactions';
import { Budgets } from './components/Budgets';
import { Insights } from './components/Insights';
import { CustomerFeedback } from './components/CustomerFeedback';
import { LayoutDashboard, Wallet, PiggyBank, BrainCircuit, MessageSquare, LogOut, Loader } from 'lucide-react';

interface Expense {
  id: number;
  amount: number;
  description: string;
  category: string;
  date: string;
}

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

interface AIInsight {
  id: number;
  type: string;
  content: string;
}

interface DashboardData {
  total_income: number;
  total_expenses: number;
  balance: number;
  recent_transactions: Expense[];
  budgets_status: BudgetStatus[];
  insights: AIInsight[];
}

export const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [currentUser, setCurrentUser] = useState<{ username: string; email: string } | null>(null);
  
  // Data States
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Authentication check on mount
  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      checkSession();
    } else {
      setIsAuthenticated(false);
      setLoading(false);
    }
  }, []);

  const checkSession = async () => {
    try {
      const user = await api.getCurrentUser();
      setCurrentUser(user);
      setIsAuthenticated(true);
      fetchData();
    } catch (err) {
      clearAuthToken();
      setIsAuthenticated(false);
      setLoading(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dbData, txList, bgList] = await Promise.all([
        api.getDashboardOverview(),
        api.getExpenses(),
        api.getBudgets()
      ]);
      setDashboardData(dbData);
      setExpenses(txList);
      setBudgets(bgList);
    } catch (err) {
      console.error('Failed to pull ledger data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = () => {
    checkSession();
  };

  const handleLogout = () => {
    clearAuthToken();
    setIsAuthenticated(false);
    setCurrentUser(null);
    setDashboardData(null);
    setExpenses([]);
    setBudgets([]);
  };

  if (isAuthenticated === null) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-primary)' }}>
        <Loader size={36} color="#6366f1" className="animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Auth onLoginSuccess={handleLoginSuccess} />;
  }

  const handleUpdateIncome = async (newIncome: number) => {
    try {
      await api.updateMonthlyIncome(newIncome);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to update monthly income');
    }
  };

  // Render Component depending on Active Tab
  const renderActiveView = () => {
    if (!dashboardData) return null;

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard data={dashboardData} setActiveTab={setActiveTab} onUpdateIncome={handleUpdateIncome} />;
      case 'transactions':
        return <Transactions expenses={expenses} onRefresh={fetchData} />;
      case 'budgets':
        return (
          <Budgets 
            budgets={budgets} 
            budgetsStatus={dashboardData.budgets_status} 
            onRefresh={fetchData} 
          />
        );
      case 'insights':
        return <Insights insights={dashboardData.insights} onRefresh={fetchData} />;
      case 'customer-feedback':
        return <CustomerFeedback />;
      default:
        return <Dashboard data={dashboardData} setActiveTab={setActiveTab} onUpdateIncome={handleUpdateIncome} />;
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <aside className="sidebar">
        <div>
          <div className="logo-container">
            <div className="logo-icon">💱</div>
            <span className="logo-text">Budget Tracker</span>
          </div>

          <nav>
            <ul className="nav-links">
              <li>
                <div 
                  className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('dashboard')}
                >
                  <LayoutDashboard size={20} />
                  <span>Dashboard</span>
                </div>
              </li>
              <li>
                <div 
                  className={`nav-item ${activeTab === 'transactions' ? 'active' : ''}`}
                  onClick={() => setActiveTab('transactions')}
                >
                  <Wallet size={20} />
                  <span>Ledger</span>
                </div>
              </li>
              <li>
                <div 
                  className={`nav-item ${activeTab === 'budgets' ? 'active' : ''}`}
                  onClick={() => setActiveTab('budgets')}
                >
                  <PiggyBank size={20} />
                  <span>Targets</span>
                </div>
              </li>
              <li>
                <div 
                  className={`nav-item ${activeTab === 'insights' ? 'active' : ''}`}
                  onClick={() => setActiveTab('insights')}
                >
                  <BrainCircuit size={20} />
                  <span>AI Insights</span>
                </div>
              </li>
              <li>
                <div 
                  className={`nav-item ${activeTab === 'customer-feedback' ? 'active' : ''}`}
                  onClick={() => setActiveTab('customer-feedback')}
                >
                  <MessageSquare size={20} />
                  <span>Feedback</span>
                </div>
              </li>
            </ul>
          </nav>
        </div>

        {/* User Card */}
        {currentUser && (
          <div className="user-info-section">
            <div className="user-avatar">
              {currentUser.username.substring(0, 2).toUpperCase()}
            </div>
            <div className="user-details">
              <span className="user-name">{currentUser.username}</span>
              <span 
                className="user-logout" 
                onClick={handleLogout}
                style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <LogOut size={12} />
                Sign out
              </span>
            </div>
          </div>
        )}
      </aside>

      {/* Main viewport */}
      <main className="main-content">
        {loading && (
          <div style={{ position: 'fixed', top: '1.5rem', right: '1.5rem', zIndex: 1000, background: 'rgba(0,0,0,0.5)', padding: '0.5rem', borderRadius: '50%', display: 'flex' }}>
            <Loader size={18} color="#818cf8" className="animate-spin" />
          </div>
        )}
        {renderActiveView()}
      </main>
    </div>
  );
};

export default App;
