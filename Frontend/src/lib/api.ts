// src/lib/api.ts
export interface Transaction {
  _id: string;
  user: string;
  date: string;
  description: string;
  category: string;
  amount: number;
  type: 'income' | 'expense';
  createdAt?: string;
  updatedAt?: string;
}

export type TransactionInput = Omit<Transaction, '_id' | 'user' | 'createdAt' | 'updatedAt'>;
export type TransactionUpdate = Partial<TransactionInput>;

export const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000") as string;

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export const getAuthHeaders = () => {
  try {
    const userJson = localStorage.getItem("user");
    if (!userJson) return {};
    const user = JSON.parse(userJson);
    return user.token ? { Authorization: `Bearer ${user.token}` } : {};
  } catch (error) {
    console.error('Error parsing user data:', error);
    return {};
  }
};

export const fetchTransactions = async (): Promise<Transaction[]> => {
  const res = await fetch(`${API_BASE}/api/transactions`, {
    headers: { ...getAuthHeaders() },
  });
  
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new ApiError(res.status, errorData.message || 'Failed to fetch transactions');
  }
  
  return res.json();
};

export const addTransaction = async (payload: TransactionInput): Promise<Transaction> => {
  if (!payload.amount || !payload.description || !payload.category || !payload.type) {
    throw new ApiError(400, 'Missing required fields');
  }

  const res = await fetch(`${API_BASE}/api/transactions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new ApiError(res.status, errorData.message || 'Failed to add transaction');
  }

  return res.json();
};

export const updateTransaction = async (
  id: string, 
  payload: TransactionUpdate
): Promise<Transaction> => {
  if (!id) {
    throw new ApiError(400, 'Transaction ID is required');
  }

  // Validate amount if provided
  if (payload.amount !== undefined && isNaN(Number(payload.amount))) {
    throw new ApiError(400, 'Amount must be a number');
  }

  const res = await fetch(`${API_BASE}/api/transactions/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new ApiError(res.status, errorData.message || 'Failed to update transaction');
  }

  return res.json();
};

export const deleteTransaction = async (id: string): Promise<{ message: string }> => {
  if (!id) {
    throw new ApiError(400, 'Transaction ID is required');
  }

  const res = await fetch(`${API_BASE}/api/transactions/${id}`, {
    method: "DELETE",
    headers: { ...getAuthHeaders() },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new ApiError(res.status, errorData.message || 'Failed to delete transaction');
  }

  return res.json();
};
