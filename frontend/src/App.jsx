import { useState, useRef, useEffect } from "react";

const BASE_URL = "http://localhost:8000";

function TerminalSpinner() {
  const [frame, setFrame] = useState(0);
  const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
  useEffect(() => {
    const t = setInterval(() => setFrame((f) => (f + 1) % frames.length), 80);
    return () => clearInterval(t);
  }, []);
  return <span style={{ color: "#4ec9b0", fontFamily: "monospace" }}>{frames[frame]}</span>;
}

export default function App() {
  const [folderPath, setFolderPath] = useState("");
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState("");
  const [ingesting, setIngesting] = useState(false);
  const [querying, setQuerying] = useState(false);
  const [ingested, setIngested] = useState(false);
  const [history, setHistory] = useState([]);
  const [activeIndex, setActiveIndex] = useState(null);
  const answerRef = useRef(null);

  const activeItem = activeIndex !== null ? history[activeIndex] : null;

  useEffect(() => {
    if (activeItem && answerRef.current) {
      answerRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeIndex]);

  const handleIngest = async () => {
    if (!folderPath.trim()) return;
    setIngesting(true);
    setStatus("Indexing codebase...");
    try {
      const res = await fetch(`${BASE_URL}/ingest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder_path: folderPath }),
      });
      const data = await res.json();
      if (data["Number of chunks stored"] !== undefined) {
        setStatus(`✓ Indexed ${data["Number of chunks stored"]} chunks`);
        setIngested(true);
        setHistory([]);
        setActiveIndex(null);
      } else {
        setStatus("✗ Ingestion failed");
      }
    } catch {
      setStatus("✗ Could not connect to backend");
    }
    setIngesting(false);
  };

  const handleQuery = async () => {
    if (!question.trim()) return;
    setQuerying(true);
    try {
      const res = await fetch(`${BASE_URL}/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      const newItem = {
        question,
        answer: data.answer || data.error || "No response",
        sources: data.sources || [],
      };
      setHistory((prev) => {
        const updated = [...prev, newItem];
        setActiveIndex(updated.length - 1);
        return updated;
      });
      setQuestion("");
    } catch {
      const newItem = { question, answer: "✗ Could not connect to backend", sources: [] };
      setHistory((prev) => {
        const updated = [...prev, newItem];
        setActiveIndex(updated.length - 1);
        return updated;
      });
    }
    setQuerying(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleQuery();
    }
  };

  return (
    <div style={styles.root}>
      {/* Icon rail */}
      <div style={styles.iconRail}>
        <div style={styles.railLogo}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="#4ec9b0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>

      {/* History sidebar */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>HISTORY</div>
        {history.length === 0 ? (
          <div style={styles.sidebarEmpty}>No questions yet</div>
        ) : (
          <div style={styles.historyList}>
            {history.map((item, i) => (
              <div
                key={i}
                onClick={() => setActiveIndex(i)}
                style={{
                  ...styles.historyItem,
                  ...(activeIndex === i ? styles.historyItemActive : {}),
                }}
              >
                <div style={styles.historyIcon}>?</div>
                <div style={styles.historyQuestion}>{item.question}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main */}
      <div style={styles.main}>
        {/* Tab bar */}
        <div style={styles.tabBar}>
          <div style={styles.tab}>
            <span style={{ color: "#4ec9b0", marginRight: 6 }}>⬡</span>
            codebase-explainer
            <span style={{ marginLeft: 8, color: "#555" }}>×</span>
          </div>
        </div>

        <div style={styles.content}>
          {/* Header */}
          <div style={styles.header}>
            <div style={styles.headerTitle}>
              <span style={styles.accent}>AI</span> Codebase Explainer
            </div>
            <div style={styles.headerSub}>Point it at any codebase. Ask anything.</div>
          </div>

          {/* Ingest panel */}
          <div style={styles.panel}>
            <div style={styles.panelLabel}>
              <span style={styles.labelDot} />
              EXPLORER — Index a codebase
            </div>
            <div style={styles.inputRow}>
              <div style={styles.inputWrapper}>
                <span style={styles.inputPrefix}>~/</span>
                <input
                  style={styles.input}
                  value={folderPath}
                  onChange={(e) => setFolderPath(e.target.value)}
                  placeholder="absolute/path/to/your/project"
                  spellCheck={false}
                />
              </div>
              <button
                style={{ ...styles.btn, ...(ingesting ? styles.btnDisabled : {}) }}
                onClick={handleIngest}
                disabled={ingesting}
              >
                {ingesting ? <><TerminalSpinner />&nbsp;Indexing</> : "⬆ Ingest"}
              </button>
            </div>
            {status && (
              <div style={{
                ...styles.statusMsg,
                color: status.startsWith("✓") ? "#4ec9b0" : status.startsWith("✗") ? "#f44747" : "#888"
              }}>
                {ingesting && <TerminalSpinner />} {status}
              </div>
            )}
          </div>

          {/* Query panel */}
          <div style={{ ...styles.panel, opacity: ingested ? 1 : 0.4, transition: "opacity 0.3s" }}>
            <div style={styles.panelLabel}>
              <span style={{ ...styles.labelDot, background: "#569cd6" }} />
              TERMINAL — Ask a question
            </div>
            <div style={styles.inputRow}>
              <div style={styles.inputWrapper}>
                <span style={styles.inputPrefix}>&gt;_</span>
                <input
                  style={styles.input}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Where is authentication handled?"
                  disabled={!ingested}
                  spellCheck={false}
                />
              </div>
              <button
                style={{ ...styles.btn, background: "#0e639c", ...(querying || !ingested ? styles.btnDisabled : {}) }}
                onClick={handleQuery}
                disabled={querying || !ingested}
              >
                {querying ? <><TerminalSpinner />&nbsp;Thinking</> : "⚡ Ask"}
              </button>
            </div>
            {!ingested && (
              <div style={styles.statusMsg}>Ingest a codebase first to enable querying</div>
            )}
          </div>

          {/* Answer */}
          {activeItem && (
            <div style={styles.answerPanel} ref={answerRef}>
              <div style={styles.answerHeader}>
                <span style={{ color: "#4ec9b0" }}>●</span>&nbsp; Response
                <span style={styles.answerQuestion}>— {activeItem.question}</span>
              </div>
              <div style={styles.answerBody}>
                {activeItem.answer.split("\n").map((line, i) => (
                  <p key={i} style={{ margin: "4px 0" }}>{line}</p>
                ))}
              </div>
              {activeItem.sources && activeItem.sources.length > 0 && (
                <div style={styles.sourcesPanel}>
                  <div style={styles.sourcesLabel}>📁 Sources</div>
                  {activeItem.sources.map((src, i) => (
                    <div key={i} style={styles.sourceItem}>
                      <span style={{ color: "#569cd6" }}>→</span> {src}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Status bar */}
        <div style={styles.statusBarBottom}>
          <span style={{ color: "#4ec9b0" }}>⬡ RAG Pipeline</span>
          <span>sentence-transformers + chromadb + groq</span>
          <span style={{ marginLeft: "auto" }}>
            {history.length > 0 ? `${history.length} question${history.length > 1 ? "s" : ""} · ` : ""}
          </span>
          <span>{ingested ? "● Indexed" : "○ Not indexed"}</span>
        </div>
      </div>
    </div>
  );
}

const styles = {
  root: {
    display: "flex",
    height: "100vh",
    width: "100vw",
    background: "#1e1e1e",
    color: "#d4d4d4",
    fontFamily: "'Cascadia Code', 'Fira Code', 'Consolas', monospace",
    overflow: "hidden",
  },
  iconRail: {
    width: 48,
    background: "#333333",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    paddingTop: 8,
    borderRight: "1px solid #252526",
    flexShrink: 0,
  },
  railLogo: { padding: "10px 0 16px" },
  sidebar: {
    width: 220,
    background: "#252526",
    borderRight: "1px solid #3c3c3c",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    overflowY: "auto",
  },
  sidebarHeader: {
    fontSize: 11,
    color: "#858585",
    letterSpacing: "0.1em",
    padding: "14px 16px 8px",
    borderBottom: "1px solid #3c3c3c",
    flexShrink: 0,
  },
  sidebarEmpty: {
    fontSize: 12,
    color: "#555",
    padding: "16px",
    fontStyle: "italic",
  },
  historyList: {
    display: "flex",
    flexDirection: "column",
    padding: "8px 0",
  },
  historyItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: 8,
    padding: "8px 12px",
    cursor: "pointer",
    borderLeft: "2px solid transparent",
    transition: "background 0.15s",
  },
  historyItemActive: {
    background: "#2a2d2e",
    borderLeft: "2px solid #4ec9b0",
  },
  historyIcon: {
    color: "#569cd6",
    fontSize: 11,
    flexShrink: 0,
    marginTop: 1,
  },
  historyQuestion: {
    fontSize: 12,
    color: "#ccc",
    lineHeight: 1.4,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  },
  main: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  tabBar: {
    background: "#252526",
    display: "flex",
    borderBottom: "1px solid #1e1e1e",
    flexShrink: 0,
  },
  tab: {
    padding: "8px 20px",
    fontSize: 13,
    background: "#1e1e1e",
    color: "#d4d4d4",
    borderTop: "1px solid #4ec9b0",
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
  },
  content: {
    flex: 1,
    overflowY: "auto",
    padding: "32px 48px",
    maxWidth: 860,
    width: "100%",
    margin: "0 auto",
    boxSizing: "border-box",
  },
  header: { marginBottom: 36 },
  headerTitle: {
    fontSize: 28,
    fontWeight: 700,
    letterSpacing: "-0.5px",
    marginBottom: 6,
    color: "#e0e0e0",
  },
  accent: { color: "#4ec9b0" },
  headerSub: { fontSize: 13, color: "#6a9955", fontStyle: "italic" },
  panel: {
    background: "#252526",
    border: "1px solid #3c3c3c",
    borderRadius: 6,
    padding: "20px 24px",
    marginBottom: 20,
  },
  panelLabel: {
    fontSize: 11,
    color: "#858585",
    letterSpacing: "0.08em",
    marginBottom: 14,
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  labelDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "#4ec9b0",
    display: "inline-block",
  },
  inputRow: { display: "flex", gap: 10, alignItems: "center" },
  inputWrapper: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    background: "#1e1e1e",
    border: "1px solid #3c3c3c",
    borderRadius: 4,
    padding: "0 12px",
  },
  inputPrefix: {
    color: "#4ec9b0",
    fontSize: 13,
    marginRight: 8,
    flexShrink: 0,
    userSelect: "none",
  },
  input: {
    flex: 1,
    background: "transparent",
    border: "none",
    outline: "none",
    color: "#d4d4d4",
    fontSize: 13,
    padding: "10px 0",
    fontFamily: "inherit",
  },
  btn: {
    background: "#16825d",
    color: "#fff",
    border: "none",
    borderRadius: 4,
    padding: "10px 18px",
    fontSize: 13,
    cursor: "pointer",
    whiteSpace: "nowrap",
    fontFamily: "inherit",
    display: "flex",
    alignItems: "center",
    gap: 4,
  },
  btnDisabled: { opacity: 0.5, cursor: "not-allowed" },
  statusMsg: {
    marginTop: 10,
    fontSize: 12,
    color: "#888",
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  answerPanel: {
    background: "#1a1a2e",
    border: "1px solid #4ec9b0",
    borderRadius: 6,
    overflow: "hidden",
  },
  answerHeader: {
    background: "#0d0d1a",
    padding: "10px 20px",
    fontSize: 12,
    color: "#858585",
    borderBottom: "1px solid #2a2a4a",
    display: "flex",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  answerQuestion: {
    color: "#555",
    fontStyle: "italic",
    fontSize: 11,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    maxWidth: 400,
  },
  answerBody: {
    padding: "20px 24px",
    fontSize: 14,
    lineHeight: 1.7,
    color: "#ce9178",
    whiteSpace: "pre-wrap",
  },
  sourcesPanel: {
    borderTop: "1px solid #2a2a4a",
    padding: "12px 24px",
    background: "#0d0d1a",
  },
  sourcesLabel: {
    fontSize: 11,
    color: "#858585",
    letterSpacing: "0.08em",
    marginBottom: 8,
  },
  sourceItem: {
    fontSize: 12,
    color: "#888",
    padding: "3px 0",
    display: "flex",
    gap: 8,
    alignItems: "center",
  },
  statusBarBottom: {
    background: "#007acc",
    color: "#fff",
    fontSize: 12,
    padding: "3px 14px",
    display: "flex",
    gap: 16,
    alignItems: "center",
    flexShrink: 0,
  },
};
