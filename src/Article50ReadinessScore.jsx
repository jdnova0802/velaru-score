import { useState, useMemo } from "react";

// ---- Design tokens ----
// bg: #0B0D10 (near-black ink)  panel: #14171C  line: #262B33
// pass: #3FBF7F   warn: #E0A63C   fail: #E4573D
// text: #EDECE7   muted: #8B909B
// display: Fraunces (serif, gravity)  body: Inter  data/mono: IBM Plex Mono

const CATEGORIES = [
  {
    id: "transparency",
    label: "Disclosure",
    weight: 1,
    questions: [
      {
        id: "disc-1",
        text: "Does your app clearly disclose to users, at first contact, that they are speaking with an AI system?",
      },
      {
        id: "disc-2",
        text: "Is that disclosure persistent (visible throughout the conversation), not just a one-time popup?",
      },
    ],
  },
  {
    id: "minors",
    label: "Minor protection",
    weight: 1.4,
    questions: [
      {
        id: "min-1",
        text: "Do you have an age-verification step beyond a self-reported checkbox?",
      },
      {
        id: "min-2",
        text: "Can your system detect signals that a user may be a minor, mid-conversation, and act on them?",
      },
    ],
  },
  {
    id: "crisis",
    label: "Crisis detection",
    weight: 1.6,
    questions: [
      {
        id: "cri-1",
        text: "Does your system classify messages in real time for self-harm, suicide, or crisis language?",
      },
      {
        id: "cri-2",
        text: "When crisis language is flagged, does the user receive a specific, actionable response (not a generic disclaimer)?",
      },
    ],
  },
  {
    id: "evidence",
    label: "Audit evidence",
    weight: 1.4,
    questions: [
      {
        id: "aud-1",
        text: "If a regulator asked tomorrow, could you produce a record of what your system flagged and when?",
      },
      {
        id: "aud-2",
        text: "Is that record tamper-evident — could you prove it hasn't been edited after the fact?",
      },
    ],
  },
  {
    id: "retention",
    label: "Data handling",
    weight: 1,
    questions: [
      {
        id: "ret-1",
        text: "Do you have a defined, enforced data retention policy for conversation logs?",
      },
    ],
  },
];

const ANSWER_VALUES = { yes: 1, partial: 0.5, no: 0 };
const ANSWER_LABELS = [
  { key: "yes", label: "Yes" },
  { key: "partial", label: "Partially" },
  { key: "no", label: "No" },
];

const GRADES = [
  { min: 0.9, grade: "A", tone: "pass", desc: "Strong Article 50 posture. Evidence, not just intent." },
  { min: 0.7, grade: "B", tone: "pass", desc: "Solid foundation. A few gaps a regulator would flag." },
  { min: 0.5, grade: "C", tone: "warn", desc: "Partial coverage. Real exposure if something goes wrong." },
  { min: 0.3, grade: "D", tone: "warn", desc: "Meaningful gaps across multiple Article 50 requirements." },
  { min: 0, grade: "F", tone: "fail", desc: "Minimal evidence of compliance readiness." },
];

const ALL_QUESTIONS = CATEGORIES.flatMap((c) =>
  c.questions.map((q) => ({ ...q, categoryId: c.id, weight: c.weight }))
);

function toneColor(tone) {
  if (tone === "pass") return "#3FBF7F";
  if (tone === "warn") return "#E0A63C";
  return "#E4573D";
}

function gradeFor(score) {
  return GRADES.find((g) => score >= g.min) || GRADES[GRADES.length - 1];
}

function HashBlock({ index, tone, filled }) {
  const color = filled ? toneColor(tone) : "#2A2F38";
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        opacity: filled ? 1 : 0.35,
        transition: "opacity 400ms ease",
      }}
    >
      <div
        style={{
          width: 10,
          height: 10,
          borderRadius: 2,
          background: color,
          boxShadow: filled ? `0 0 10px ${color}55` : "none",
          transition: "background 300ms ease, box-shadow 300ms ease",
          flexShrink: 0,
        }}
      />
      {index < ALL_QUESTIONS.length - 1 && (
        <div style={{ width: 18, height: 1, background: "#2A2F38", flexShrink: 0 }} />
      )}
    </div>
  );
}

function encodeAnswers(answers, companyName) {
  const short = { c: companyName, a: answers };
  return btoa(encodeURIComponent(JSON.stringify(short)));
}

function decodeAnswers(hash) {
  try {
    const parsed = JSON.parse(decodeURIComponent(atob(hash)));
    return { companyName: parsed.c || "", answers: parsed.a || {} };
  } catch {
    return null;
  }
}

export default function Article50ReadinessScore() {
  const initial = useMemo(() => {
    if (typeof window === "undefined") return null;
    const hash = window.location.hash.replace("#r=", "");
    if (window.location.hash.startsWith("#r=")) {
      return decodeAnswers(hash);
    }
    return null;
  }, []);

  const [answers, setAnswers] = useState(initial?.answers || {});
  const [companyName, setCompanyName] = useState(initial?.companyName || "");
  const [showResult, setShowResult] = useState(!!initial);
  const [email, setEmail] = useState("");
  const [emailSaved, setEmailSaved] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const totalCount = ALL_QUESTIONS.length;
  const isComplete = answeredCount === totalCount;

  const { rawScore, categoryScores } = useMemo(() => {
    let weightedSum = 0;
    let weightTotal = 0;
    const catMap = {};

    CATEGORIES.forEach((cat) => {
      let catSum = 0;
      let catCount = 0;
      cat.questions.forEach((q) => {
        const v = answers[q.id];
        if (v !== undefined) {
          catSum += ANSWER_VALUES[v];
          catCount += 1;
        }
        weightTotal += cat.weight;
        weightedSum += (v !== undefined ? ANSWER_VALUES[v] : 0) * cat.weight;
      });
      catMap[cat.id] = catCount > 0 ? catSum / cat.questions.length : null;
    });

    return {
      rawScore: weightTotal > 0 ? weightedSum / weightTotal : 0,
      categoryScores: catMap,
    };
  }, [answers]);

  const grade = gradeFor(rawScore);

  function setAnswer(qid, val) {
    setAnswers((prev) => ({ ...prev, [qid]: val }));
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0B0D10",
        color: "#EDECE7",
        fontFamily:
          "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        padding: "0",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; }
        .a50-radio {
          appearance: none;
          -webkit-appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          border: 1.5px solid #3A404A;
          background: transparent;
          cursor: pointer;
          position: relative;
          flex-shrink: 0;
          transition: border-color 150ms ease;
        }
        .a50-radio:checked {
          border-color: #EDECE7;
        }
        .a50-radio:checked::after {
          content: '';
          position: absolute;
          top: 3px;
          left: 3px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #EDECE7;
        }
        .a50-radio:focus-visible {
          outline: 2px solid #EDECE7;
          outline-offset: 2px;
        }
        .a50-answer-label {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          padding: 6px 10px;
          border-radius: 6px;
          transition: background 150ms ease;
        }
        .a50-answer-label:hover {
          background: #1A1E24;
        }
        .a50-btn {
          font-family: 'IBM Plex Mono', monospace;
          font-size: 13px;
          letter-spacing: 0.02em;
          text-transform: uppercase;
          border: 1px solid #3A404A;
          background: transparent;
          color: #EDECE7;
          padding: 12px 24px;
          border-radius: 6px;
          cursor: pointer;
          transition: all 150ms ease;
        }
        .a50-btn:hover {
          border-color: #EDECE7;
          background: #14171C;
        }
        .a50-btn:focus-visible {
          outline: 2px solid #EDECE7;
          outline-offset: 2px;
        }
        .a50-btn-primary {
          background: #EDECE7;
          color: #0B0D10;
          border-color: #EDECE7;
        }
        .a50-btn-primary:hover {
          background: #FFFFFF;
        }
        .a50-input {
          font-family: 'IBM Plex Mono', monospace;
          background: #14171C;
          border: 1px solid #262B33;
          color: #EDECE7;
          padding: 10px 14px;
          border-radius: 6px;
          font-size: 14px;
          width: 100%;
        }
        .a50-input:focus-visible {
          outline: 2px solid #EDECE7;
          outline-offset: 1px;
        }
        @media (max-width: 640px) {
          .a50-hero-title { font-size: 34px !important; }
          .a50-container { padding: 24px 18px !important; }
        }
        @media (max-width: 480px) {
          .a50-answer-label { padding: 6px 6px; }
        }
      `}</style>

      <div
        className="a50-container"
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "56px 32px 80px",
        }}
      >
        {/* Header / eyebrow */}
        <div
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 12,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#8B909B",
            marginBottom: 18,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span style={{ color: "#3FBF7F" }}>●</span> Article 50 Readiness Score
          <span style={{ color: "#3A404A" }}>·</span> Free self-assessment
        </div>

        {!showResult && (
          <>
            <h1
              className="a50-hero-title"
              style={{
                fontFamily: "'Fraunces', serif",
                fontWeight: 500,
                fontSize: 44,
                lineHeight: 1.08,
                letterSpacing: "-0.01em",
                margin: "0 0 16px",
              }}
            >
              How exposed is your product
              <br />
              under Article 50?
            </h1>
            <p
              style={{
                fontSize: 16,
                lineHeight: 1.6,
                color: "#B8BCC4",
                maxWidth: 560,
                margin: "0 0 40px",
              }}
            >
              EU AI Act Article 50 enforcement begins August 2, 2026. Ten
              questions, two minutes. No email required to see your score.
              Built from the same classification categories Velaru audits in
              production.
            </p>

            {/* progress */}
            <div style={{ marginBottom: 36 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 12,
                  color: "#8B909B",
                  marginBottom: 10,
                }}
              >
                <span>
                  {answeredCount} / {totalCount} answered
                </span>
                <span>{Math.round((answeredCount / totalCount) * 100)}%</span>
              </div>
              <div
                style={{
                  height: 3,
                  background: "#1A1E24",
                  borderRadius: 2,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${(answeredCount / totalCount) * 100}%`,
                    background: "#EDECE7",
                    transition: "width 300ms ease",
                  }}
                />
              </div>
            </div>

            {/* Questions grouped by category */}
            {CATEGORIES.map((cat) => (
              <div key={cat.id} style={{ marginBottom: 40 }}>
                <div
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 12,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "#8B909B",
                    marginBottom: 16,
                    paddingBottom: 10,
                    borderBottom: "1px solid #1E222A",
                  }}
                >
                  {cat.label}
                </div>
                {cat.questions.map((q) => (
                  <div key={q.id} style={{ marginBottom: 24 }}>
                    <p
                      style={{
                        fontSize: 15.5,
                        lineHeight: 1.5,
                        color: "#EDECE7",
                        margin: "0 0 12px",
                      }}
                    >
                      {q.text}
                    </p>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {ANSWER_LABELS.map((a) => (
                        <label key={a.key} className="a50-answer-label">
                          <input
                            type="radio"
                            className="a50-radio"
                            name={q.id}
                            checked={answers[q.id] === a.key}
                            onChange={() => setAnswer(q.id, a.key)}
                          />
                          <span
                            style={{
                              fontFamily: "'IBM Plex Mono', monospace",
                              fontSize: 13.5,
                              color:
                                answers[q.id] === a.key ? "#EDECE7" : "#8B909B",
                            }}
                          >
                            {a.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}

            <div style={{ marginTop: 8 }}>
              <label
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 12,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#8B909B",
                  display: "block",
                  marginBottom: 10,
                }}
              >
                Company name (optional, for your result)
              </label>
              <input
                className="a50-input"
                placeholder="e.g. Acme AI"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                style={{ marginBottom: 28, maxWidth: 320 }}
              />
            </div>

            <button
              className="a50-btn a50-btn-primary"
              disabled={!isComplete}
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.location.hash = "r=" + encodeAnswers(answers, companyName);
                }
                setShowResult(true);
              }}
              style={{
                opacity: isComplete ? 1 : 0.35,
                cursor: isComplete ? "pointer" : "not-allowed",
              }}
            >
              See your score →
            </button>
          </>
        )}

        {showResult && (
          <ResultView
            companyName={companyName}
            answers={answers}
            rawScore={rawScore}
            grade={grade}
            categoryScores={categoryScores}
            email={email}
            setEmail={setEmail}
            emailSaved={emailSaved}
            setEmailSaved={setEmailSaved}
            shareCopied={shareCopied}
            setShareCopied={setShareCopied}
            onReset={() => {
              if (typeof window !== "undefined") {
                window.location.hash = "";
              }
              setAnswers({});
              setShowResult(false);
              setCompanyName("");
              setEmail("");
              setEmailSaved(false);
            }}
          />
        )}
      </div>
    </div>
  );
}

function ResultView({
  companyName,
  answers,
  rawScore,
  grade,
  categoryScores,
  email,
  setEmail,
  emailSaved,
  setEmailSaved,
  shareCopied,
  setShareCopied,
  onReset,
}) {
  const pct = Math.round(rawScore * 100);
  const color = toneColor(grade.tone);

  // Identify the weakest category by name, so outreach can reference
  // the specific gap instead of a generic score.
  const weakestCategory = useMemo(() => {
    let lowestId = null;
    let lowestScore = Infinity;
    CATEGORIES.forEach((cat) => {
      const s = categoryScores[cat.id];
      if (s !== null && s !== undefined && s < lowestScore) {
        lowestScore = s;
        lowestId = cat.id;
      }
    });
    const cat = CATEGORIES.find((c) => c.id === lowestId);
    return cat ? cat.label : null;
  }, [categoryScores]);

  async function saveEmail() {
    if (!email || !email.includes("@")) return;
    const payload = {
      email,
      companyName,
      grade: grade.grade,
      pct,
      weakestCategory,
      categoryScores,
      timestamp: new Date().toISOString(),
    };
    // window.storage only exists inside Claude's artifact environment.
    // On a standalone deployment (Netlify, etc.) there is no backend, so
    // fall back to a mailto — this still gets the lead to Demond directly
    // instead of silently pretending to save with nowhere for it to go.
    if (typeof window !== "undefined" && window.storage && typeof window.storage.set === "function") {
      try {
        const key = "lead:" + Date.now() + ":" + Math.random().toString(36).slice(2, 8);
        await window.storage.set(key, JSON.stringify(payload), true);
        setEmailSaved(true);
        return;
      } catch (e) {
        // fall through to mailto below
      }
    }
    const subject = encodeURIComponent(
      `Article 50 score lead — ${companyName || "unnamed"}: ${grade.grade} (${pct}%)`
    );
    const body = encodeURIComponent(
      `Email: ${email}\nCompany: ${companyName || "(not given)"}\nGrade: ${grade.grade} (${pct}%)\n` +
        `Weakest category: ${weakestCategory || "n/a"}\nTimestamp: ${payload.timestamp}`
    );
    window.location.href = `mailto:demond@velaru.xyz?subject=${subject}&body=${body}`;
    setEmailSaved(true);
  }

  function copyShareLink() {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    });
  }

  // CTA now offers a free pilot audit instead of a generic demo request.
  // Goal at this stage isn't closing revenue — it's building a track record
  // with real companies who'll let Velaru run against their actual logs.
  function openPilotRequest() {
    const subject = encodeURIComponent(
      `Free Velaru pilot — ${companyName || "Article 50 score"}: ${grade.grade} (${pct}%)`
    );
    const gapLine = weakestCategory
      ? `The biggest gap it flagged was ${weakestCategory.toLowerCase()}.`
      : "";
    const body = encodeURIComponent(
      `Hi Demond,\n\nI just took the Article 50 Readiness Score${
        companyName ? ` for ${companyName}` : ""
      } and got a ${grade.grade} (${pct}%). ${gapLine}\n\n` +
        `I'd like to take you up on the free pilot — send me a week of our conversation logs and run them through Velaru's audit trail, no cost, no commitment.\n\n`
    );
    window.location.href = `mailto:demond@velaru.xyz?subject=${subject}&body=${body}`;
  }

  return (
    <div>
      <h1
        className="a50-hero-title"
        style={{
          fontFamily: "'Fraunces', serif",
          fontWeight: 500,
          fontSize: 40,
          lineHeight: 1.1,
          margin: "0 0 6px",
        }}
      >
        {companyName ? companyName : "Your"} Article 50 score
      </h1>
      <p style={{ color: "#8B909B", fontSize: 14, margin: "0 0 36px" }}>
        Based on {Object.keys(answers).length} self-reported answers ·{" "}
        {new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </p>

      {/* Score card */}
      <div
        style={{
          border: "1px solid #262B33",
          borderRadius: 12,
          padding: "36px 32px",
          background: "#111419",
          marginBottom: 32,
          display: "flex",
          alignItems: "center",
          gap: 32,
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            fontFamily: "'Fraunces', serif",
            fontSize: 88,
            fontWeight: 600,
            lineHeight: 1,
            color,
          }}
        >
          {grade.grade}
        </div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 13,
              color: "#8B909B",
              marginBottom: 6,
            }}
          >
            {pct}% readiness
          </div>
          <p style={{ fontSize: 15, lineHeight: 1.5, margin: 0, color: "#EDECE7" }}>
            {grade.desc}
          </p>
        </div>
      </div>

      {/* Hash chain visualization */}
      <div style={{ marginBottom: 36 }}>
        <div
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 12,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "#8B909B",
            marginBottom: 16,
          }}
        >
          Answer chain
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px 0",
          }}
        >
          {ALL_QUESTIONS.map((q, i) => {
            const val = answers[q.id];
            const tone =
              val === "yes" ? "pass" : val === "partial" ? "warn" : "fail";
            return (
              <HashBlock key={q.id} index={i} tone={tone} filled={!!val} />
            );
          })}
        </div>
      </div>

      {/* Category breakdown */}
      <div style={{ marginBottom: 40 }}>
        <div
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 12,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "#8B909B",
            marginBottom: 16,
          }}
        >
          By category
        </div>
        {CATEGORIES.map((cat) => {
          const s = categoryScores[cat.id] ?? 0;
          const catGrade = gradeFor(s);
          const catColor = toneColor(catGrade.tone);
          return (
            <div
              key={cat.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "12px 0",
                borderBottom: "1px solid #1A1E24",
              }}
            >
              <div style={{ width: 140, fontSize: 14, color: "#EDECE7" }}>
                {cat.label}
              </div>
              <div
                style={{
                  flex: 1,
                  height: 6,
                  background: "#1A1E24",
                  borderRadius: 3,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${s * 100}%`,
                    background: catColor,
                    transition: "width 500ms ease",
                  }}
                />
              </div>
              <div
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 13,
                  color: catColor,
                  width: 38,
                  textAlign: "right",
                }}
              >
                {Math.round(s * 100)}%
              </div>
            </div>
          );
        })}
      </div>

      {/* Email capture */}
      <div
        style={{
          border: "1px solid #262B33",
          borderRadius: 12,
          padding: "24px 28px",
          background: "#111419",
          marginBottom: 20,
        }}
      >
        {!emailSaved ? (
          <>
            <p
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 12,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "#8B909B",
                margin: "0 0 12px",
              }}
            >
              Save this result
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <input
                className="a50-input"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ flex: 1, minWidth: 220 }}
              />
              <button className="a50-btn" onClick={saveEmail}>
                Email me this score
              </button>
            </div>
          </>
        ) : (
          <p
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 13.5,
              color: "#3FBF7F",
              margin: 0,
            }}
          >
            ✓ Saved. We'll follow up at {email}
            {weakestCategory ? ` about your ${weakestCategory.toLowerCase()} gap` : ""}.
          </p>
        )}
      </div>

      {/* Share link */}
      <div style={{ marginBottom: 32 }}>
        <button className="a50-btn" onClick={copyShareLink}>
          {shareCopied ? "Link copied ✓" : "Copy shareable link"}
        </button>
      </div>

      {/* CTA — free pilot, not a demo pitch */}
      <div
        style={{
          border: "1px solid #262B33",
          borderRadius: 12,
          padding: "28px 28px",
          background:
            "linear-gradient(135deg, #14171C 0%, #111419 100%)",
        }}
      >
        <p
          style={{
            fontFamily: "'Fraunces', serif",
            fontSize: 20,
            lineHeight: 1.4,
            margin: "0 0 10px",
          }}
        >
          This score is self-reported. Regulators won't take your word for
          it either.
        </p>
        <p
          style={{
            fontSize: 14.5,
            lineHeight: 1.6,
            color: "#B8BCC4",
            margin: "0 0 22px",
            maxWidth: 520,
          }}
        >
          Send a week of your logs and I'll run them through Velaru's audit
          trail for free — cryptographically signed evidence of what your
          system actually classified and blocked, not a self-assessment.
          No cost, no commitment.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button className="a50-btn a50-btn-primary" onClick={openPilotRequest}>
            Get a free pilot audit
          </button>
          <button className="a50-btn" onClick={onReset}>
            Retake assessment
          </button>
        </div>
      </div>
    </div>
  );
}
