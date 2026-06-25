from pydantic import BaseModel, EmailStr
from typing import Optional, List
import datetime

# --- Token Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None


# --- User Schemas ---
class UserBase(BaseModel):
    username: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class IncomeUpdate(BaseModel):
    monthly_income: float

class User(UserBase):
    id: int
    monthly_income: float
    created_at: datetime.datetime

    class Config:
        from_attributes = True


# --- Expense Schemas ---
class ExpenseBase(BaseModel):
    amount: float
    description: str
    category: str
    date: datetime.date

class ExpenseCreate(ExpenseBase):
    pass

class Expense(ExpenseBase):
    id: int
    user_id: int
    created_at: datetime.datetime

    class Config:
        from_attributes = True


# --- Budget Schemas ---
class BudgetBase(BaseModel):
    category: str
    amount: float
    start_date: datetime.date
    end_date: datetime.date

class BudgetCreate(BudgetBase):
    pass

class Budget(BudgetBase):
    id: int
    user_id: int
    created_at: datetime.datetime

    class Config:
        from_attributes = True


# --- AI Insight Schemas ---
class AIInsightBase(BaseModel):
    type: str
    content: str

class AIInsight(AIInsightBase):
    id: Optional[int] = None
    user_id: int
    created_at: Optional[datetime.datetime] = None

    class Config:
        from_attributes = True


# --- Custom Dashboard Response Schemas ---
class DashboardOverview(BaseModel):
    total_income: float
    total_expenses: float
    balance: float
    recent_transactions: List[Expense]
    budgets_status: List[dict] # {category, limit, spent, percent}
    insights: List[AIInsight]

class CategoryPredictionRequest(BaseModel):
    description: str

class CategoryPredictionResponse(BaseModel):
    description: str
    category: str
    confidence: float
