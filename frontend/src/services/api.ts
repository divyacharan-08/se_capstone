const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Retrieve token from local storage
export const getAuthToken = (): string | null => {
  return localStorage.getItem('token');
};

// Set token in local storage
export const setAuthToken = (token: string): void => {
  localStorage.setItem('token', token);
};

// Clear token from local storage
export const clearAuthToken = (): void => {
  localStorage.removeItem('token');
};

// Helper for authenticated requests
const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Set Content-Type default if not multipart (for login forms)
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorMessage = 'An error occurred';
    try {
      const data = await response.json();
      errorMessage = data.detail || errorMessage;
    } catch {
      // fallback if not JSON
    }
    throw new Error(errorMessage);
  }

  return response.json();
};

export const api = {
  // Auth
  login: async (username: string, password: string) => {
    // Standard OAuth2 form-data login
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);

    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.detail || 'Login failed');
    }

    const data = await response.json();
    setAuthToken(data.access_token);
    return data;
  },

  register: async (username: string, email: string, password: string) => {
    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
  },

  getCurrentUser: async () => {
    return apiRequest('/api/auth/me');
  },

  updateMonthlyIncome: async (monthly_income: number) => {
    return apiRequest('/api/users/income', {
      method: 'PUT',
      body: JSON.stringify({ monthly_income }),
    });
  },

  // Expenses CRUD
  getExpenses: async () => {
    return apiRequest('/api/expenses');
  },

  createExpense: async (expense: { amount: number; description: string; category: string; date: string }) => {
    return apiRequest('/api/expenses', {
      method: 'POST',
      body: JSON.stringify(expense),
    });
  },

  updateExpense: async (id: number, expense: { amount: number; description: string; category: string; date: string }) => {
    return apiRequest(`/api/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(expense),
    });
  },

  deleteExpense: async (id: number) => {
    return apiRequest(`/api/expenses/${id}`, {
      method: 'DELETE',
    });
  },

  // AI Predict Category
  predictCategory: async (description: string) => {
    return apiRequest('/api/expenses/predict-category', {
      method: 'POST',
      body: JSON.stringify({ description }),
    });
  },

  // Budgets CRUD
  getBudgets: async () => {
    return apiRequest('/api/budgets');
  },

  createBudget: async (budget: { category: string; amount: number; start_date: string; end_date: string }) => {
    return apiRequest('/api/budgets', {
      method: 'POST',
      body: JSON.stringify(budget),
    });
  },

  deleteBudget: async (id: number) => {
    return apiRequest(`/api/budgets/${id}`, {
      method: 'DELETE',
    });
  },

  // Insights Dashboard
  getDashboardOverview: async () => {
    return apiRequest('/api/insights/dashboard');
  },

  retrainModel: async () => {
    return apiRequest('/api/insights/re-train', {
      method: 'POST',
    });
  },
};
