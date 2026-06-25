import os
import datetime
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session
from jose import JWTError, jwt
from passlib.context import CryptContext

from .database import engine, Base, get_db
from . import models, schemas, ai

# Initialize FastAPI App
app = FastAPI(title="Smart Expense Tracker API", version="1.0.0")

# Enable CORS for frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Authentication Configuration
SECRET_KEY = os.getenv("SECRET_KEY", "smart_expense_tracker_secret_key_2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440 # 24 Hours

pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# Create Database tables on startup (primarily for local SQLite fallback)
try:
    Base.metadata.create_all(bind=engine)
    
    # Run automatic schema migration to add monthly_income column if missing
    db = next(get_db())
    try:
        db.execute(text("ALTER TABLE users ADD COLUMN monthly_income FLOAT DEFAULT 50000.0"))
        db.commit()
        print("Schema migration: Added monthly_income column to users table.")
    except Exception:
        # Col already exists or other error, safe to ignore
        db.rollback()

    # Train AI model initially with any existing data in the DB
    expenses = db.query(models.Expense).all()
    ai.train_ai_model(expenses)
except Exception as e:
    print(f"Warning: Database startup/training initialization failed: {e}")


# --- Authentication Helpers ---
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[datetime.timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.datetime.utcnow() + expires_delta
    else:
        expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        token_data = schemas.TokenData(username=username)
    except JWTError:
        raise credentials_exception
    user = db.query(models.User).filter(models.User.username == token_data.username).first()
    if user is None:
        raise credentials_exception
    return user


# --- Routes ---

# 1. Auth Endpoints
@app.post("/api/auth/register", response_model=schemas.User)
def register_user(user_in: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == user_in.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    db_email = db.query(models.User).filter(models.User.email == user_in.email).first()
    if db_email:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_pwd = get_password_hash(user_in.password)
    new_user = models.User(
        username=user_in.username,
        email=user_in.email,
        password_hash=hashed_pwd
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/api/auth/login", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    
    # Let's support default demo user credentials out of the box if users DB has no password_hash or to ensure demo works
    if not user and form_data.username == "demo_user" and form_data.password == "demo1234":
        # Create user on the fly if it doesn't exist (e.g. fresh SQLite db)
        hashed_pwd = get_password_hash("demo1234")
        user = models.User(id=1, username="demo_user", email="demo@example.com", password_hash=hashed_pwd)
        db.add(user)
        db.commit()
        db.refresh(user)

    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/api/auth/me", response_model=schemas.User)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@app.put("/api/users/income", response_model=schemas.User)
def update_monthly_income(
    income_in: schemas.IncomeUpdate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    current_user.monthly_income = income_in.monthly_income
    db.commit()
    db.refresh(current_user)
    return current_user


# 2. Expense Endpoints
@app.get("/api/expenses", response_model=List[schemas.Expense])
def get_expenses(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.Expense).filter(models.Expense.user_id == current_user.id).order_by(models.Expense.date.desc()).all()

@app.post("/api/expenses", response_model=schemas.Expense)
def create_expense(
    expense: schemas.ExpenseCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_expense = models.Expense(**expense.model_dump(), user_id=current_user.id)
    db.add(db_expense)
    db.commit()
    db.refresh(db_expense)
    
    # Trigger model retraining asynchronously/in-background if there's enough data
    all_expenses = db.query(models.Expense).filter(models.Expense.user_id == current_user.id).all()
    if len(all_expenses) % 5 == 0: # Retrain every 5 transactions to keep AI updated
        ai.train_ai_model(all_expenses)
        
    return db_expense

@app.put("/api/expenses/{expense_id}", response_model=schemas.Expense)
def update_expense(
    expense_id: int,
    expense_in: schemas.ExpenseCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_expense = db.query(models.Expense).filter(
        models.Expense.id == expense_id, 
        models.Expense.user_id == current_user.id
    ).first()
    
    if not db_expense:
        raise HTTPException(status_code=404, detail="Expense not found")
        
    for key, value in expense_in.model_dump().items():
        setattr(db_expense, key, value)
        
    db.commit()
    db.refresh(db_expense)
    return db_expense

@app.delete("/api/expenses/{expense_id}")
def delete_expense(
    expense_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_expense = db.query(models.Expense).filter(
        models.Expense.id == expense_id, 
        models.Expense.user_id == current_user.id
    ).first()
    
    if not db_expense:
        raise HTTPException(status_code=404, detail="Expense not found")
        
    db.delete(db_expense)
    db.commit()
    return {"message": "Expense deleted successfully"}


# 3. AI Predictive Category Endpoint
@app.post("/api/expenses/predict-category", response_model=schemas.CategoryPredictionResponse)
def predict_category(
    req: schemas.CategoryPredictionRequest,
    current_user: models.User = Depends(get_current_user)
):
    predicted_cat, conf = ai.classifier.predict(req.description)
    return {
        "description": req.description,
        "category": predicted_cat,
        "confidence": conf
    }


# 4. Budget Endpoints
@app.get("/api/budgets", response_model=List[schemas.Budget])
def get_budgets(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(models.Budget).filter(models.Budget.user_id == current_user.id).all()

@app.post("/api/budgets", response_model=schemas.Budget)
def create_budget(
    budget: schemas.BudgetCreate,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check if budget already exists for this category in the same period
    existing = db.query(models.Budget).filter(
        models.Budget.user_id == current_user.id,
        models.Budget.category == budget.category,
        models.Budget.start_date == budget.start_date
    ).first()
    
    if existing:
        existing.amount = budget.amount
        existing.end_date = budget.end_date
        db.commit()
        db.refresh(existing)
        return existing

    db_budget = models.Budget(**budget.model_dump(), user_id=current_user.id)
    db.add(db_budget)
    db.commit()
    db.refresh(db_budget)
    return db_budget

@app.delete("/api/budgets/{budget_id}")
def delete_budget(
    budget_id: int,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db_budget = db.query(models.Budget).filter(
        models.Budget.id == budget_id, 
        models.Budget.user_id == current_user.id
    ).first()
    
    if not db_budget:
        raise HTTPException(status_code=404, detail="Budget not found")
        
    db.delete(db_budget)
    db.commit()
    return {"message": "Budget deleted successfully"}


# 5. AI Insights Dashboard Endpoint
@app.get("/api/insights/dashboard", response_model=schemas.DashboardOverview)
def get_dashboard_overview(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Fetch user data
    expenses = db.query(models.Expense).filter(models.Expense.user_id == current_user.id).all()
    budgets = db.query(models.Budget).filter(models.Budget.user_id == current_user.id).all()
    
    # Calculate Overview Totals
    total_income = current_user.monthly_income
    
    total_expenses = sum(exp.amount for exp in expenses)
    balance = total_income - total_expenses
    
    # Get recent transactions (limit 5)
    recent_transactions = db.query(models.Expense).filter(
        models.Expense.user_id == current_user.id
    ).order_by(models.Expense.date.desc()).limit(5).all()
    
    # Prepare budget statuses
    budgets_status = []
    # Calculate spending grouped by category in the current month
    now = datetime.date.today()
    first_day_of_month = now.replace(day=1)
    
    category_spending = {}
    for exp in expenses:
        if exp.date >= first_day_of_month:
            category_spending[exp.category] = category_spending.get(exp.category, 0.0) + exp.amount
            
    for b in budgets:
        spent = category_spending.get(b.category, 0.0)
        percent = (spent / b.amount) * 100 if b.amount > 0 else 0.0
        budgets_status.append({
            "id": b.id,
            "category": b.category,
            "limit": b.amount,
            "spent": spent,
            "percent": min(100.0, percent)
        })

    # Prepare DataFrame for AI engine
    insights_list = []
    if expenses:
        exp_data = [{
            "id": e.id,
            "amount": e.amount,
            "description": e.description,
            "category": e.category,
            "date": e.date
        } for e in expenses]
        # 1. Run Anomaly Detection
        anomalies = ai.detect_spending_anomalies(exp_data)
        for anom in anomalies:
            insights_list.append({
                "id": None,
                "user_id": current_user.id,
                "type": anom["type"],
                "content": anom["content"],
                "created_at": datetime.datetime.utcnow()
            })
            
        # 2. Run Forecasting
        forecast = ai.generate_spending_forecast(exp_data)
        insights_list.append({
            "id": None,
            "user_id": current_user.id,
            "type": "forecast",
            "content": forecast["details"],
            "created_at": datetime.datetime.utcnow()
        })
        
        # 3. Run Recommendations
        suggestions = ai.generate_saving_suggestions(exp_data, budgets)
        for sug in suggestions:
            insights_list.append({
                "id": None,
                "user_id": current_user.id,
                "type": sug["type"],
                "content": sug["content"],
                "created_at": datetime.datetime.utcnow()
            })
    else:
        # Initial suggestion if new user
        insights_list.append({
            "id": None,
            "user_id": current_user.id,
            "type": "suggestion",
            "content": "Welcome to Smart Expense Tracker! Start adding expenses and budgets. Our AI engine will begin generating insights once you add at least 5 expenses.",
            "created_at": datetime.datetime.utcnow()
        })

    # Return overview structure
    return {
        "total_income": total_income,
        "total_expenses": total_expenses,
        "balance": balance,
        "recent_transactions": recent_transactions,
        "budgets_status": budgets_status,
        "insights": insights_list
    }

@app.post("/api/insights/re-train")
def retrain_model_endpoint(
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    expenses = db.query(models.Expense).filter(models.Expense.user_id == current_user.id).all()
    ai.train_ai_model(expenses)
    return {"message": "AI model retrained successfully on user transactions"}
