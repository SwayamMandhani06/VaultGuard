import "dotenv/config";
import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import fs from "fs";
import { fileURLToPath } from "url";
import path from "path";

const app = express();
const PORT = 3001;

// ─── Resolve __dirname in ESM ──────────────────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// ─── Load Real Dataset ────────────────────────────────────────────────────────
const TRANSACTIONS_PATH = path.join(__dirname, "data", "transactions.json");

let allTransactions = JSON.parse(fs.readFileSync(TRANSACTIONS_PATH, "utf-8"));
console.log(`[DATA] Loaded ${allTransactions.length} transactions from transactions.json`);

// ─── In-Memory Stores ─────────────────────────────────────────────────────────
/** Map<transactionId, "confirmed" | "false_positive"> */
const feedbackStore = new Map();

/** Array of generated SAR objects, stored newest-first */
const sarHistory = [];

// ─── Utility: Fisher-Yates Shuffle (in-place) ─────────────────────────────────
function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * GET /api/transactions
 * Returns a fresh random sample of 30 transactions on every call.
 */
app.get("/api/transactions", (_req, res) => {
  const sample = shuffleArray([...allTransactions]).slice(0, 30);
  res.json(sample);
});

/**
 * GET /api/stats
 * Computes aggregate statistics from the FULL dataset (all ~892 rows).
 */
app.get("/api/stats", (_req, res) => {
  const totalTransactions = allTransactions.length;
  const flaggedCount = allTransactions.filter((t) => t.isFlagged).length;
  const fraudRate = ((flaggedCount / totalTransactions) * 100).toFixed(1);
  const totalAmount = allTransactions.reduce((sum, t) => sum + t.amount, 0);
  const fraudAmount = allTransactions
    .filter((t) => t.isFlagged)
    .reduce((sum, t) => sum + t.amount, 0);

  res.json({ totalTransactions, flaggedCount, fraudRate, totalAmount, fraudAmount });
});

/**
 * GET /api/transaction/:id
 * Returns a single transaction plus up to 5 "linked" transactions
 * that share the same userId, location, or merchant.
 */
app.get("/api/transaction/:id", (req, res) => {
  const { id } = req.params;
  const transaction = allTransactions.find((t) => t.id === id);

  if (!transaction) {
    return res.status(404).json({ error: `Transaction ${id} not found.` });
  }

  const linkedTransactions = allTransactions
    .filter(
      (t) =>
        t.id !== id &&
        (t.userId === transaction.userId ||
          t.location === transaction.location ||
          t.merchant === transaction.merchant)
    )
    .slice(0, 5);

  res.json({ transaction, linkedTransactions });
});

/**
 * POST /api/feedback
 * Body: { transactionId, feedback: "confirmed" | "false_positive" }
 * Persists analyst feedback and updates the transaction's isFlagged state.
 */
app.post("/api/feedback", (req, res) => {
  const { transactionId, feedback } = req.body;

  if (!transactionId || !["confirmed", "false_positive"].includes(feedback)) {
    return res.status(400).json({
      error: 'Body must include transactionId and feedback ("confirmed" | "false_positive").',
    });
  }

  const txn = allTransactions.find((t) => t.id === transactionId);
  if (!txn) {
    return res.status(404).json({ error: `Transaction ${transactionId} not found.` });
  }

  // Store feedback
  feedbackStore.set(transactionId, feedback);

  // Mutate in-memory transaction
  txn.analystVerified = true;
  if (feedback === "false_positive") {
    txn.isFlagged = false;
  }
  // "confirmed" keeps isFlagged as-is (true)

  res.json({ success: true, transactionId, feedback });
});

/**
 * GET /api/feedback/stats
 * Returns analyst review statistics across all submitted feedback.
 */
app.get("/api/feedback/stats", (_req, res) => {
  const totalReviewed = feedbackStore.size;
  let confirmedFraud = 0;
  let falsePositives = 0;

  for (const value of feedbackStore.values()) {
    if (value === "confirmed") confirmedFraud++;
    else falsePositives++;
  }

  const accuracy =
    totalReviewed > 0 ? ((confirmedFraud / totalReviewed) * 100).toFixed(1) : "0.0";

  res.json({ totalReviewed, confirmedFraud, falsePositives, accuracy });
});

/**
 * GET /api/sar-history
 * Returns all previously generated SARs, newest first.
 */
app.get("/api/sar-history", (_req, res) => {
  res.json([...sarHistory].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)));
});

/**
 * POST /api/generate-sar
 * Enhanced: pulls last 2 SARs for RAG-style context before calling Groq.
 * Saves the result to sarHistory.
 */
app.post("/api/generate-sar", async (req, res) => {
  const { transaction } = req.body;

  if (!transaction) {
    return res.status(400).json({ error: "Missing transaction in request body." });
  }

  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const year = new Date().getFullYear();

  const riskLevel =
    transaction.fraudScore >= 85
      ? "CRITICAL"
      : transaction.fraudScore >= 70
        ? "HIGH"
        : "MEDIUM";

  // ── RAG-style context: append last 2 SARs to the system prompt ───────────
  const recentSARs = [...sarHistory]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 2);

  const pastSARBlock =
    recentSARs.length > 0
      ? `\n\nHere are examples of past SARs for consistency:\n${recentSARs
        .map((s) => s.narrative)
        .join("\n---\n")}`
      : "";

  const systemPrompt =
    "You are a financial compliance officer. Generate formal Suspicious Activity Reports." +
    pastSARBlock;

  const userPrompt = `Generate a formal SAR report for this transaction:
ID: ${transaction.id}
Amount: ₹${transaction.amount}
Merchant: ${transaction.merchant}
Location: ${transaction.location}
Type: ${transaction.type}
Fraud Score: ${transaction.fraudScore}/100
Reason Flagged: ${transaction.fraudReason}

Format the SAR as:
SUSPICIOUS ACTIVITY REPORT
Report ID: SAR-${year}-${transaction.id}
Date: ${today}
Risk Level: ${riskLevel}
Subject Transaction: ${transaction.id}

Narrative:
[3-4 sentences describing the suspicious activity formally]

Recommended Action:
[1-2 sentences]

Generated by: VaultGuard AI | Confidential`;

  // ── Fallback SAR (used when Groq is unavailable) ──────────────────────────
  const fallbackNarrative = `SUSPICIOUS ACTIVITY REPORT
Report ID: SAR-${year}-${transaction.id}
Date: ${today}
Risk Level: ${riskLevel}
Subject Transaction: ${transaction.id}

Narrative:
This report documents a suspicious financial transaction identified by the VaultGuard automated fraud detection system. Transaction ${transaction.id} involved a ${transaction.type} of ₹${transaction.amount} processed through ${transaction.merchant}, originating from ${transaction.location}. The transaction received a fraud score of ${transaction.fraudScore}/100, primarily attributed to ${transaction.fraudReason?.replace(/_/g, " ") ?? "multiple risk indicators"}. Immediate compliance review is warranted given the elevated risk profile associated with this activity.

Recommended Action:
Escalate to the AML Compliance team for manual review and consider placing a temporary hold on the account pending investigation.

Generated by: VaultGuard AI | Confidential`;

  /** Helper: persist SAR to sarHistory and respond */
  function saveSARAndRespond(narrative) {
    const sarEntry = {
      id: `SAR-${Date.now()}`,
      transactionId: transaction.id,
      narrative,
      timestamp: new Date().toISOString(),
      riskLevel,
    };
    sarHistory.push(sarEntry);
    res.json({ narrative });
  }

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        max_tokens: 500,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!groqRes.ok) {
      const errBody = await groqRes.text();
      console.error(`Groq API error ${groqRes.status}:`, errBody);
      return saveSARAndRespond(fallbackNarrative);
    }

    const data = await groqRes.json();
    const narrative = data?.choices?.[0]?.message?.content?.trim();

    if (!narrative) {
      console.warn("Groq returned an empty narrative, using fallback.");
      return saveSARAndRespond(fallbackNarrative);
    }

    saveSARAndRespond(narrative);
  } catch (err) {
    console.error("Groq API call failed:", err.message);
    saveSARAndRespond(fallbackNarrative);
  }
});

// ─── Start Server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`VaultGuard server running on port ${PORT}`);
});
