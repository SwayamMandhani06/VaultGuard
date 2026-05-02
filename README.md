# 🔒 VaultGuard
### AI-Powered Fraud Detection & Transaction Narrative Generation

> A real-time fraud detection dashboard that uses Generative AI to detect suspicious financial transactions and automatically generate Suspicious Activity Reports (SARs).

---

## 📌 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Endpoints](#api-endpoints)
- [How It Works](#how-it-works)
- [Team](#team)

---

## Overview

VaultGuard is a mini project built as part of the **Generative AI** course at **PCET's Pimpri Chinchwad College of Engineering**, demonstrating real-world application of GenAI in the financial domain.

The system simulates a live transaction monitoring pipeline where:
- Transactions are scored for fraud risk using a rule-based engine
- Flagged transactions are surfaced on an alert dashboard
- An LLM (via Groq API) generates formal SAR narratives for flagged transactions on demand

---

## ✨ Features

| Feature | Description |
|---|---|
| 📊 Analytics Overview | Live stats — total transactions, fraud rate, flagged alerts, amount monitored |
| 🔴 Live Transaction Feed | Auto-refreshing table of simulated transactions with color-coded risk scores |
| 🚨 Fraud Alerts Panel | Dedicated panel showing only flagged transactions with fraud reason tags |
| 🤖 SAR Generator | Click any flagged transaction to generate a formal SAR report using Groq LLM |
| 📈 Charts | Bar chart (transactions by hour) + Pie chart (fraud type distribution) |
| 🔔 Toast Notifications | Real-time alerts when new suspicious transactions are detected |
| 🔍 Filter & Search | Filter transactions by risk level — All / Safe / Medium / High |
| 📄 Download SAR | Export generated SAR reports as PDF |

---

## 🛠 Tech Stack

**Frontend**
- React 18 (Vite)
- Tailwind CSS
- Recharts

**Backend**
- Node.js
- Express.js
- Groq API (`llama3-8b-8192` model)

**AI / LLM**
- [Groq API](https://console.groq.com) — Free, fast LLaMA 3 inference for SAR generation

---

## 📁 Project Structure

```
vaultguard/
├── server/
│   ├── index.js          # Express server, all API routes
│   └── .env              # GROQ_API_KEY goes here
├── frontend/
│   ├── src/
│   │   ├── App.jsx           # Main app, state management
│   │   └── components/
│   │       ├── Navbar.jsx
│   │       ├── StatsCards.jsx
│   │       ├── TransactionTable.jsx
│   │       ├── FraudAlertsPanel.jsx
│   │       ├── Charts.jsx
│   │       └── SARModal.jsx
│   ├── index.html
│   └── vite.config.js
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js v18+
- A free [Groq API key](https://console.groq.com)

### 1. Clone the repository

```bash
git clone https://github.com/SwayamMandhani06/vaultguard.git
cd vaultguard
```

### 2. Setup the Backend

```bash
cd server
npm install
```

Create a `.env` file inside `/server`:

```env
GROQ_API_KEY=your_groq_api_key_here
```

Start the server:

```bash
node index.js
# Server runs on http://localhost:3001
```

### 3. Setup the Frontend

```bash
cd ../frontend
npm install
npm run dev
# App runs on http://localhost:5173
```

### 4. Open the Dashboard

Visit **http://localhost:5173** in your browser.

---

## 🔑 Environment Variables

| Variable | Description | Where to get it |
|---|---|---|
| `GROQ_API_KEY` | API key for Groq LLM inference | [console.groq.com](https://console.groq.com) |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/transactions` | Returns 20 simulated transactions with fraud scores |
| `GET` | `/api/stats` | Returns aggregate stats (total, flagged, fraud rate, amounts) |
| `POST` | `/api/generate-sar` | Accepts a transaction object, returns AI-generated SAR narrative |

### Sample Transaction Object

```json
{
  "id": "TXN-4821",
  "amount": 14750.00,
  "merchant": "CryptoXchange Ltd.",
  "location": "Lagos, NG",
  "timestamp": "2026-05-01T14:32:00Z",
  "userId": "USR-291",
  "type": "wire_transfer",
  "fraudScore": 87,
  "isFlagged": true,
  "fraudReason": "unusual_location"
}
```

### Sample SAR Response

```json
{
  "narrative": "SUSPICIOUS ACTIVITY REPORT\n\nReport ID: SAR-2026-4821\nDate: May 1, 2026\n\nThis report documents a suspicious wire transfer of $14,750.00 initiated by account USR-291 to CryptoXchange Ltd., originating from Lagos, NG — a location inconsistent with the account holder's historical transaction profile..."
}
```

---

## ⚙️ How It Works

```
Transaction Data (Simulated)
        ↓
Rule-Based Fraud Scoring Engine (Backend)
  - High amount threshold
  - Unusual geolocation
  - Transaction velocity spike
  - Suspicious merchant category
        ↓
Fraud Score (0–100) assigned to each transaction
        ↓
Score > 65 → Flagged → Appears in Fraud Alerts Panel
        ↓
Analyst clicks "Generate SAR"
        ↓
POST /api/generate-sar → Groq API (LLaMA 3)
        ↓
Formal SAR Narrative returned & displayed
        ↓
Analyst downloads PDF report
```

---

## 👥 Team

| Name | Roll No |
|---|---|
| Swayam Mandhani | 123B1B184 |
| Mohd. Zeeshan Siddique | 123B1B193 |
| Pruthviraj Mule | 123B1B199 |

**Guide:** Prof. Krutika Lohiya
**Course:** Generative AI
**Institution:** PCET's Pimpri Chinchwad College of Engineering, Pune
**Academic Year:** 2025–26

---

> *VaultGuard is a demonstration project built for academic purposes. Transaction data is fully simulated.*
