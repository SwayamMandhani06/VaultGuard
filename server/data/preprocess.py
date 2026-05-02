"""
preprocess.py
-------------
Processes the Kaggle Credit Card Fraud Detection dataset (creditcard.csv)
and generates a realistic transactions.json file for VaultGuard.

Usage:
    python server/data/preprocess.py

Dependencies:
    pip install pandas numpy
"""

import json
import os
import random
from datetime import datetime, timedelta

import numpy as np
import pandas as pd

# ─── Paths ────────────────────────────────────────────────────────────────────
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(SCRIPT_DIR, "creditcard.csv")
OUTPUT_PATH = os.path.join(SCRIPT_DIR, "transactions.json")

# ─── Merchant pools ───────────────────────────────────────────────────────────
MERCHANTS_LOW = ["Zomato", "Swiggy", "DMart", "PhonePe Wallet", "Shell Petrol"]
MERCHANTS_MID = ["Amazon IN", "Flipkart", "BigBasket", "Reliance Smart", "IndiGo Airlines"]
MERCHANTS_HIGH = ["HDFC ATM", "Apple Store", "Samsung India", "Nykaa", "MakeMyTrip"]
MERCHANTS_PREMIUM = [
    "CryptoXchange Ltd",
    "FX Global Transfer",
    "BinanceP2P",
    "Wire Transfer Int.",
    "ShadowPay Ltd",
]

# ─── Location pools ───────────────────────────────────────────────────────────
LOCATIONS_FOREIGN_HIGH = ["Lagos, NG", "Moscow, RU", "Hong Kong, HK"]
LOCATIONS_FOREIGN_MID = ["Dubai, UAE", "Singapore, SG", "London, UK"]
LOCATIONS_DOMESTIC = ["Mumbai, IN", "Delhi, IN", "Bangalore, IN", "Pune, IN", "Chennai, IN"]

# ─── Transaction type options ─────────────────────────────────────────────────
TYPES_UPI_ATM = ["upi", "atm_withdrawal"]

# ─── Base timestamp ───────────────────────────────────────────────────────────
BASE_TIMESTAMP = datetime(2026, 4, 30, 0, 0, 0)


# ─── Helper functions ─────────────────────────────────────────────────────────

def assign_merchant(amount: float) -> str:
    if amount < 20:
        return random.choice(MERCHANTS_LOW)
    elif amount < 200:
        return random.choice(MERCHANTS_MID)
    elif amount < 1000:
        return random.choice(MERCHANTS_HIGH)
    else:
        return random.choice(MERCHANTS_PREMIUM)


def assign_location(v1: float) -> str:
    if v1 < -2:
        return random.choice(LOCATIONS_FOREIGN_HIGH)
    elif v1 < 0:
        return random.choice(LOCATIONS_FOREIGN_MID)
    else:
        return random.choice(LOCATIONS_DOMESTIC)


def assign_type(v2: float) -> str:
    if v2 < -1:
        return "crypto_exchange"
    elif v2 < 0:
        return "wire_transfer"
    elif v2 < 1:
        return "card_payment"
    else:
        return random.choice(TYPES_UPI_ATM)


def compute_fraud_score(
    is_fraud: bool,
    amount: float,
    location: str,
    txn_type: str,
) -> int:
    score = 70 if is_fraud else 10

    if amount > 1000:
        score += 15

    # Foreign if location does NOT end with ", IN"
    if not location.endswith(", IN"):
        score += 20

    if txn_type in ("crypto_exchange", "wire_transfer"):
        score += 15

    return max(0, min(100, score))


def dominant_fraud_reason(
    is_fraud: bool,
    amount: float,
    location: str,
    txn_type: str,
) -> str | None:
    """Return the single most impactful rule that raised the fraud score, or None."""
    reasons = []

    if is_fraud:
        reasons.append(("Historical fraud pattern", 70))
    if not location.endswith(", IN"):
        reasons.append(("Foreign transaction location", 20))
    if txn_type in ("crypto_exchange", "wire_transfer"):
        reasons.append(("High-risk transaction type", 15))
    if amount > 1000:
        reasons.append(("Unusually high amount", 15))

    if not reasons:
        return None

    # Return the reason with the highest weight
    reasons.sort(key=lambda x: x[1], reverse=True)
    return reasons[0][0]


# ─── Main ─────────────────────────────────────────────────────────────────────

def main():
    print("=" * 60)
    print("  VaultGuard — Transaction Data Preprocessor")
    print("=" * 60)

    # 1. Load CSV
    print(f"\n[1/4] Loading dataset from: {CSV_PATH}")
    if not os.path.exists(CSV_PATH):
        raise FileNotFoundError(
            f"creditcard.csv not found at {CSV_PATH}.\n"
            "Download it from: https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud"
        )

    df = pd.read_csv(CSV_PATH)
    print(f"      Loaded {len(df):,} rows × {len(df.columns)} columns.")

    # 2. Sample
    print("\n[2/4] Sampling data …")
    fraud_df = df[df["Class"] == 1]
    legit_df = df[df["Class"] == 0].sample(n=400, random_state=42)

    combined = pd.concat([fraud_df, legit_df]).sample(frac=1, random_state=42).reset_index(drop=True)

    total_rows = len(combined)
    fraud_count = int((combined["Class"] == 1).sum())
    legit_count = int((combined["Class"] == 0).sum())
    print(f"      Fraud rows : {fraud_count}")
    print(f"      Legit rows : {legit_count}")
    print(f"      Total rows : {total_rows}")

    # 3. Build transaction objects
    print("\n[3/4] Generating transaction objects …")
    transactions = []

    for idx, row in combined.iterrows():
        amount = round(float(row["Amount"]), 2)
        v1 = round(float(row["V1"]), 4)
        v2 = round(float(row["V2"]), 4)
        v3 = round(float(row["V3"]), 4)
        is_fraud = bool(row["Class"] == 1)

        merchant = assign_merchant(amount)
        location = assign_location(v1)
        txn_type = assign_type(v2)
        timestamp = (BASE_TIMESTAMP + timedelta(seconds=float(row["Time"]))).isoformat()
        fraud_score = compute_fraud_score(is_fraud, amount, location, txn_type)
        is_flagged = fraud_score > 65
        fraud_reason = dominant_fraud_reason(is_fraud, amount, location, txn_type) if is_flagged else None

        txn = {
            "id": f"TXN-{idx + 1:04d}",
            "amount": amount,
            "merchant": merchant,
            "location": location,
            "userId": f"USR-{random.randint(100, 999)}",
            "type": txn_type,
            "timestamp": timestamp,
            "isRealFraud": is_fraud,
            "v1": v1,
            "v2": v2,
            "v3": v3,
            "fraudScore": fraud_score,
            "isFlagged": is_flagged,
            "fraudReason": fraud_reason,
        }
        transactions.append(txn)

    flagged_count = sum(1 for t in transactions if t["isFlagged"])

    # 4. Save JSON
    print(f"\n[4/4] Saving to: {OUTPUT_PATH}")
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(transactions, f, indent=2, ensure_ascii=False)
    print(f"      Wrote {len(transactions)} transaction records.")

    # 5. Summary
    print("\n" + "=" * 60)
    print("  Summary")
    print("=" * 60)
    print(f"  Total transactions : {total_rows}")
    print(f"  Fraud transactions : {fraud_count}")
    print(f"  Legit transactions : {legit_count}")
    print(f"  Flagged (score>65) : {flagged_count}")
    print("=" * 60)
    print(f"\n[OK] Done! Output -> {OUTPUT_PATH}\n")


if __name__ == "__main__":
    random.seed(42)
    np.random.seed(42)
    main()
