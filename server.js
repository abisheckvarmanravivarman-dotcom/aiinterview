import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "CHANGE_ME_IN_PRODUCTION";

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "50kb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 120 }));
app.use(express.static(path.join(__dirname, "public")));

const roles = [
  { id: "software", name: "Software Developer", icon: "⌘", description: "DSA, programming, APIs, databases and software engineering." },
  { id: "data", name: "Data Analyst", icon: "◫", description: "SQL, Excel, statistics, dashboards and analytical thinking." },
  { id: "ai", name: "AI / ML Engineer", icon: "◉", description: "ML fundamentals, Python, model evaluation and deployment." },
  { id: "cyber", name: "Cybersecurity Analyst", icon: "⌁", description: "Security fundamentals, threats, networking and incident response." },
  { id: "marketing", name: "Digital Marketing", icon: "✦", description: "SEO, campaigns, analytics, content and growth strategy." },
  { id: "hr", name: "HR / Talent Acquisition", icon: "◎", description: "Recruitment, communication, conflict resolution and people operations." }
];

const questionBank = {
  software: [
    "Tell me about a project you built and the technical decisions you made.",
    "How would you design a scalable REST API for a growing application?",
    "Explain a difficult bug you faced and how you debugged it.",
    "When would you choose SQL over NoSQL?",
    "How do you keep your code maintainable when a project grows?"
  ],
  data: [
    "Walk me through a data analysis project you have completed.",
    "How would you handle missing or inconsistent data?",
    "Explain the difference between correlation and causation.",
    "Write or describe a SQL query to find the second-highest salary.",
    "How would you present a complex insight to a non-technical manager?"
  ],
  ai: [
    "Explain overfitting and three ways to reduce it.",
    "Describe a machine-learning project and how you evaluated the model.",
    "What is the difference between precision and recall?",
    "How would you deploy an ML model for a production application?",
    "What would you do if your training data contains strong bias?"
  ],
  cyber: [
    "What is the difference between authentication and authorization?",
    "How would you investigate a suspected phishing incident?",
    "Explain the principle of least privilege.",
    "What is a common web vulnerability you would prioritize fixing?",
    "How would you communicate a security incident to management?"
  ],
  marketing: [
    "Describe a campaign you would build for a new product with a small budget.",
    "How do SEO and paid search complement each other?",
    "Which metrics would you track for a conversion campaign?",
    "Tell me about a time you used data to change a marketing decision.",
    "How would you handle a campaign that is getting clicks but no conversions?"
  ],
  hr: [
    "How would you structure an interview for a difficult-to-fill role?",
    "Tell me about a conflict you helped resolve.",
    "How would you evaluate whether a candidate is a good culture add?",
    "What would you do if a hiring manager and candidate expectations conflict?",
    "How would you make a recruitment process more inclusive?"
  ]
};

function auth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ error: "Authentication required." });
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Session expired. Please log in again." });
  }
}

app.post("/api/login", async (req, res) => {
  const { userType, id, password } = req.body || {};
  if (!id || !password || !["student", "admin"].includes(userType))
    return res.status(400).json({ error: "Enter valid login details." });

  if (userType === "admin") {
    const adminId = process.env.ADMIN_ID;
    const hash = process.env.ADMIN_PASSWORD_HASH;
    if (!adminId || !hash || id !== adminId || !(await bcrypt.compare(password, hash)))
      return res.status(401).json({ error: "Invalid credentials." });
  } else {
    // Demo student accounts are intentionally not stored in frontend/source.
    // Replace this with your college DB in production.
    const validDemo = [
      { id: "student001", password: "Student@123" },
      { id: "student002", password: "Student@123" }
    ];
    const found = validDemo.find(x => x.id === id);
    if (!found || !(await bcrypt.compare(password, await bcrypt.hash(found.password, 10))))
      return res.status(401).json({ error: "Invalid student credentials." });
  }

  const token = jwt.sign({ id, userType }, JWT_SECRET, { expiresIn: "2h" });
  res.json({ token, user: { id, userType } });
});

app.get("/api/roles", auth, (req, res) => res.json(roles));

app.get("/api/questions/:role", auth, (req, res) => {
  const questions = questionBank[req.params.role];
  if (!questions) return res.status(404).json({ error: "Role not found." });
  res.json({ questions });
});

app.post("/api/evaluate", auth, (req, res) => {
  const { question, answer } = req.body || {};
  if (!question || !answer?.trim()) return res.status(400).json({ error: "Question and answer are required." });

  // Hackathon-ready deterministic evaluator. Swap this endpoint for your LLM provider.
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const lengthScore = Math.min(30, Math.round(words.length * 0.7));
  const structureScore = /because|therefore|first|second|example|result|impact|however/i.test(answer) ? 20 : 10;
  const technicalScore = Math.min(35, Math.round(words.length * 0.35) + (/[A-Z]{2,}|API|SQL|Python|Java|model|database|testing|security|campaign/i.test(answer) ? 10 : 0));
  const clarityScore = Math.min(15, answer.length > 100 ? 15 : answer.length > 50 ? 10 : 5);
  const score = Math.max(0, Math.min(100, lengthScore + structureScore + technicalScore + clarityScore));

  const feedback = score >= 75
    ? "Strong answer. You gave enough detail and showed clear reasoning. Add one concrete metric or outcome to make it even stronger."
    : score >= 50
      ? "Good start. Try using a clear Situation → Action → Result structure and include a specific example."
      : "Your answer needs more depth. Explain what you personally did, why you chose that approach, and what the outcome was.";

  res.json({
    score,
    feedback,
    breakdown: { relevance: Math.min(10, Math.round(score / 10)), structure: Math.min(10, Math.round(structureScore / 2)), technicalDepth: Math.min(10, Math.round(technicalScore / 3.5)), clarity: Math.min(10, Math.round(clarityScore / 1.5)) }
  });
});

app.get("/api/admin/overview", auth, (req, res) => {
  if (req.user.userType !== "admin") return res.status(403).json({ error: "Admin only." });
  res.json({ roles: roles.length, questions: Object.values(questionBank).flat().length, students: 2 });
});

app.get("/{*splat}", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

export default app;

if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => console.log(`AI Interview Platform running at http://localhost:${PORT}`));
}
