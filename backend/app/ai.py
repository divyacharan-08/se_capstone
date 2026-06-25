import math
import re
import logging
from collections import Counter, defaultdict
from typing import List, Dict, Any, Tuple
import datetime

logger = logging.getLogger(__name__)

# Default seed dataset for training the classifier
SEED_DATA = [
    # Food & Dining
    ("Starbucks Coffee", "Food & Dining"),
    ("McDonalds Lunch", "Food & Dining"),
    ("Whole Foods Grocery store", "Food & Dining"),
    ("Dunkin Donuts breakfast", "Food & Dining"),
    ("Walmart Grocery Run", "Food & Dining"),
    ("Subway Sandwich", "Food & Dining"),
    ("Burger King Meal", "Food & Dining"),
    ("Taco Bell food", "Food & Dining"),
    ("Pizza Hut Delivery", "Food & Dining"),
    ("Dinner at Italian Restaurant", "Food & Dining"),
    # Transportation
    ("Uber Ride Home", "Transportation"),
    ("Gas station fuel fill-up", "Transportation"),
    ("Lyft Ride to office", "Transportation"),
    ("Subway Metro Ticket", "Transportation"),
    ("Chevron Gas", "Transportation"),
    ("Shell Fuel station", "Transportation"),
    ("Parking garage ticket", "Transportation"),
    ("Train ticket transit", "Transportation"),
    ("Bus fare commuter", "Transportation"),
    # Entertainment
    ("Netflix Subscription monthly", "Entertainment"),
    ("Spotify Premium Music", "Entertainment"),
    ("AMC Movie Tickets and Snacks", "Entertainment"),
    ("Steam Game Sale purchase", "Entertainment"),
    ("PlayStation Network Store", "Entertainment"),
    ("Disney Plus Subscription", "Entertainment"),
    ("Concert tickets event", "Entertainment"),
    ("Bowling alley game night", "Entertainment"),
    # Health & Fitness
    ("Gym Membership Fee monthly", "Health & Fitness"),
    ("Pharmacy allergy medicine", "Health & Fitness"),
    ("Dentist teeth cleaning co-pay", "Health & Fitness"),
    ("Doctor clinic consultation", "Health & Fitness"),
    ("Yoga studio class", "Health & Fitness"),
    ("Vitamin store supplement", "Health & Fitness"),
    # Shopping
    ("New running shoes Nike", "Shopping"),
    ("Amazon Order online", "Shopping"),
    ("Zara Jacket clothing", "Shopping"),
    ("BestBuy electronics laptop charger", "Shopping"),
    ("Target department store", "Shopping"),
    ("Apple Online Store iPhone case", "Shopping"),
    ("H&M T-shirt clothes", "Shopping"),
    # Rent & Housing
    ("Apartment Monthly Rent", "Rent & Housing"),
    ("Landlord rental housing payment", "Rent & Housing"),
    # Utilities
    ("Electric Utility Bill PGE", "Utilities"),
    ("Water utility bill city", "Utilities"),
    ("Comcast Internet Broadband", "Utilities"),
    ("T-Mobile Phone Bill cellular", "Utilities"),
    ("Waste disposal garbage bill", "Utilities")
]

class PurePythonNaiveBayes:
    """
    A pure-Python Multinomial Naive Bayes classifier.
    Requires no C-extensions or external math libraries.
    """
    def __init__(self):
        self.class_counts = Counter()
        self.word_counts = defaultdict(Counter)
        self.class_word_totals = Counter()
        self.vocab = set()
        self.is_trained = False

    def tokenize(self, text: str) -> List[str]:
        # Normalize text and split into words
        text = text.lower()
        words = re.findall(r'\b\w+\b', text)
        return words

    def fit(self, data: List[Tuple[str, str]]):
        # Reset parameters
        self.class_counts = Counter()
        self.word_counts = defaultdict(Counter)
        self.class_word_totals = Counter()
        self.vocab = set()

        for description, category in data:
            self.class_counts[category] += 1
            words = self.tokenize(description)
            for word in words:
                self.word_counts[category][word] += 1
                self.class_word_totals[category] += 1
                self.vocab.add(word)
        
        self.is_trained = len(self.class_counts) > 0

    def predict(self, text: str) -> Tuple[str, float]:
        if not self.is_trained:
            return "Other", 0.0

        words = self.tokenize(text)
        best_class = None
        max_log_prob = -float('inf')
        total_docs = sum(self.class_counts.values())

        # Calculate posterior probabilities
        class_probs = {}
        for category in self.class_counts:
            # Prior P(Category)
            prior = self.class_counts[category] / total_docs
            log_prob = math.log(prior)

            # Likelihoods P(Word|Category) with Laplace smoothing
            vocab_size = len(self.vocab)
            for word in words:
                word_count = self.word_counts[category][word]
                word_prob = (word_count + 1) / (self.class_word_totals[category] + vocab_size + 1)
                log_prob += math.log(word_prob)

            class_probs[category] = log_prob
            if log_prob > max_log_prob:
                max_log_prob = log_prob
                best_class = category

        # Compute confidence score by normal exponentiation of log probs (Softmax approximation)
        try:
            # Shift log probs to avoid overflow
            max_log = max(class_probs.values())
            shifted_probs = {c: math.exp(lp - max_log) for c, lp in class_probs.items()}
            total_sum = sum(shifted_probs.values())
            confidence = shifted_probs[best_class] / total_sum if total_sum > 0 else 0.0
        except Exception:
            confidence = 0.5

        return best_class, confidence


class ExpenseClassifier:
    """
    Wrapper around PurePythonNaiveBayes supporting overrides and re-training.
    """
    def __init__(self):
        self.model = PurePythonNaiveBayes()
        self._pretrain()

    def _pretrain(self):
        try:
            self.model.fit(SEED_DATA)
        except Exception as e:
            logger.error(f"Error pre-training Pure Classifier: {e}")

    def train_on_user_data(self, user_expenses: List[Tuple[str, str]]):
        try:
            all_data = list(SEED_DATA) + user_expenses
            self.model.fit(all_data)
            logger.info("Pure Classifier trained successfully on user history.")
        except Exception as e:
            logger.error(f"Error training model: {e}")
            self._pretrain()

    def predict(self, description: str) -> Tuple[str, float]:
        # Keyword overrides for high precision
        desc_lower = description.lower()
        if "rent" in desc_lower or "landlord" in desc_lower:
            return "Rent & Housing", 1.0
        if "electric" in desc_lower or "power" in desc_lower or "internet" in desc_lower or "wifi" in desc_lower or "utility" in desc_lower:
            return "Utilities", 1.0

        return self.model.predict(description)


# Global instance
classifier = ExpenseClassifier()


def train_ai_model(expenses: List[Any]):
    user_data = []
    for exp in expenses:
        if exp.description and exp.category:
            user_data.append((exp.description, exp.category))
    
    if len(user_data) > 0:
        classifier.train_on_user_data(user_data)


def detect_spending_anomalies(expenses: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Detect spending anomalies using pure Python statistical functions.
    """
    anomalies = []
    if len(expenses) < 5:
        return anomalies

    try:
        # Group transactions by category
        cat_expenses = defaultdict(list)
        for exp in expenses:
            cat_expenses[exp["category"]].append(exp)

        # 1. Single Transaction Anomalies
        for category, items in cat_expenses.items():
            if len(items) < 3:
                continue

            amounts = [item["amount"] for item in items]
            
            # Compute mean
            mean = sum(amounts) / len(amounts)
            
            # Compute sample standard deviation
            variance = sum((x - mean) ** 2 for x in amounts) / max(1, len(amounts) - 1)
            std = math.sqrt(variance)

            if std == 0:
                continue

            for item in items:
                z_score = (item["amount"] - mean) / std
                if z_score > 2.0 and item["amount"] > 50.0:
                    anomalies.append({
                        "type": "anomaly",
                        "content": f"Large Transaction Alert: You spent ₹{item['amount']:.2f} at '{item['description']}' on {item['date']}, which is significantly higher than your typical {category} spending (avg: ₹{mean:.2f})."
                    })

        # 2. Weekly Spurt Detection
        # Group by week and category
        weekly_spending = defaultdict(lambda: defaultdict(float))
        for exp in expenses:
            # Parse date
            try:
                date_obj = datetime.datetime.strptime(str(exp["date"]), "%Y-%m-%d")
                week_str = date_obj.strftime("%Y-%U") # Year and Week number
                weekly_spending[exp["category"]][week_str] += exp["amount"]
            except Exception:
                continue

        for category, weeks in weekly_spending.items():
            weekly_totals = list(weeks.values())
            if len(weekly_totals) < 3:
                continue

            mean = sum(weekly_totals) / len(weekly_totals)
            variance = sum((x - mean) ** 2 for x in weekly_totals) / max(1, len(weekly_totals) - 1)
            std = math.sqrt(variance)

            if std == 0:
                continue

            # Check latest week
            latest_week = sorted(weeks.keys())[-1]
            latest_spend = weeks[latest_week]
            z_score = (latest_spend - mean) / std

            if z_score > 1.5 and latest_spend > 100.0:
                anomalies.append({
                    "type": "anomaly",
                    "content": f"Weekly Spurt: Your spending in {category} this week (₹{latest_spend:.2f}) is 1.5x higher than your weekly average of ₹{mean:.2f}."
                })

    except Exception as e:
        logger.error(f"Anomaly detection failed: {e}")

    return anomalies


def generate_spending_forecast(expenses: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Project spending using a pure Python Linear Regression calculation.
    """
    default_result = {"predicted_total": 0.0, "trend": "flat", "details": ""}
    if not expenses:
        return default_result

    try:
        # Group by date
        daily_spending = defaultdict(float)
        dates = []
        for exp in expenses:
            try:
                date_str = str(exp["date"])
                date_obj = datetime.datetime.strptime(date_str, "%Y-%m-%d")
                daily_spending[date_obj] += exp["amount"]
                dates.append(date_obj)
            except Exception:
                continue

        if not daily_spending:
            return default_result

        min_date = min(daily_spending.keys())
        max_date = max(daily_spending.keys())
        total_days = max(1, (max_date - min_date).days + 1)

        # Build daily series
        daily_series = []
        for i in range(total_days):
            curr_date = min_date + datetime.timedelta(days=i)
            daily_series.append((i, daily_spending.get(curr_date, 0.0)))

        if len(daily_series) < 5:
            # Standard average fallback
            total_sum = sum(exp["amount"] for exp in expenses)
            span_days = max(1, (max_date - min_date).days)
            avg_daily = total_sum / span_days
            predicted = avg_daily * 30
            return {
                "predicted_total": round(predicted, 2),
                "trend": "stable",
                "details": f"Based on your daily average spending of ₹{avg_daily:.2f}, you are projected to spend ₹{predicted:.2f} next month."
            }

        # Calculate Linear Regression variables
        # x is day index, y is amount
        n = len(daily_series)
        sum_x = sum(x for x, y in daily_series)
        sum_y = sum(y for x, y in daily_series)
        sum_xx = sum(x*x for x, y in daily_series)
        sum_xy = sum(x*y for x, y in daily_series)

        denominator = n * sum_xx - sum_x * sum_x
        if denominator == 0:
            slope = 0.0
            intercept = sum_y / n
        else:
            slope = (n * sum_xy - sum_x * sum_y) / denominator
            intercept = (sum_y - slope * sum_x) / n

        # Predict next 30 days
        predicted_total = 0.0
        for i in range(total_days, total_days + 30):
            val = slope * i + intercept
            predicted_total += max(0.0, val) # clamp to non-negative

        trend = "stable"
        if slope > 0.5:
            trend = "increasing"
        elif slope < -0.5:
            trend = "decreasing"

        avg_daily = sum_y / n
        details = (
            f"Your spending is trending {trend}. Next month's forecasted total is ₹{predicted_total:.2f}. "
            f"Average daily spend is currently ₹{avg_daily:.2f}."
        )

        return {
            "predicted_total": round(predicted_total, 2),
            "trend": trend,
            "details": details
        }

    except Exception as e:
        logger.error(f"Forecasting failed: {e}")
        return default_result


def generate_saving_suggestions(expenses: List[Dict[str, Any]], budgets: List[Any]) -> List[Dict[str, Any]]:
    """
    Pure Python rules engine generating personalized saving tips.
    """
    suggestions = []
    if not expenses:
        return suggestions

    try:
        # Category spending summaries
        cat_spending = defaultdict(float)
        total_spent = 0.0
        for exp in expenses:
            cat_spending[exp["category"]] += exp["amount"]
            total_spent += exp["amount"]

        # 1. Budget Alerts
        budget_map = {b.category: b.amount for b in budgets}
        for category, spent in cat_spending.items():
            if category in budget_map:
                limit = budget_map[category]
                percent = (spent / limit) * 100
                if percent >= 90:
                    suggestions.append({
                        "type": "suggestion",
                        "content": f"Critical Budget Alert: You have exhausted {percent:.1f}% of your ₹{limit:.2f} budget for {category}. We recommend freezing purchases in this category for the rest of the cycle."
                    })
                elif percent >= 75:
                    suggestions.append({
                        "type": "suggestion",
                        "content": f"Budget Warning: You spent {percent:.1f}% of your ₹{limit:.2f} {category} budget. Try swapping commercial alternatives with low-cost options to avoid overspending."
                    })

        # 2. SubscriptionCreep Detection
        # Check descriptions for subscription keywords
        subs = defaultdict(list)
        keywords = ["subscription", "premium", "monthly", "netflix", "spotify", "disney", "hulu", "gym", "prime"]
        for exp in expenses:
            desc_lower = exp["description"].lower()
            if any(k in desc_lower for k in keywords):
                subs[exp["description"]].append(exp["amount"])

        duplicate_subs = [desc for desc, payments in subs.items() if len(payments) > 1]
        if duplicate_subs:
            suggestions.append({
                "type": "suggestion",
                "content": f"Subscription Audit: You have recurring payments for {', '.join(duplicate_subs)}. Review if you use all of them regularly to save up to ₹{sum(sum(p) for p in subs.values()):.2f}/month."
            })

        # 3. Ratio Alerts
        for category, spent in cat_spending.items():
            ratio = spent / total_spent if total_spent > 0 else 0.0
            if category == "Food & Dining" and ratio > 0.35 and spent > 150:
                suggestions.append({
                    "type": "suggestion",
                    "content": f"Dining Check-up: Food & Dining accounts for {ratio*100:.1f}% of your total spending. Cooking at home just 2 more times a week could save you around ₹{spent * 0.15:.2f} this month."
                })
            elif category == "Shopping" and ratio > 0.25 and spent > 100:
                suggestions.append({
                    "type": "suggestion",
                    "content": f"Shopping Alert: Shopping represents {ratio*100:.1f}% of your expenses. Implementing a '48-hour wait rule' before hitting checkout can help curb impulse buys."
                })

        # 4. Fallback Suggestion
        if not suggestions:
            suggestions.append({
                "type": "suggestion",
                "content": "Excellent Work! Your spending habits look balanced and you're pacing well under budget. Consider transfering 10% of your remaining balance to a high-yield savings account."
            })

    except Exception as e:
        logger.error(f"Suggestions generation failed: {e}")

    return suggestions
