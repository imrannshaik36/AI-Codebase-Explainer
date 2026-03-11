AI Codebase Explainer

> Point it at any codebase. Ask anything. Get answers grounded in actual code.

A full-stack RAG (Retrieval Augmented Generation) application that ingests any code repository, indexes it using vector embeddings, and lets you ask natural language questions about it — returning precise answers with source file references.

---

## 🎥 Demo

> Ingest a codebase → Ask questions → Get answers with sources

![Demo](./demo.gif)

---

## 🚀 Features

- **Codebase Ingestion** — Recursively loads any project, filters out noise (node_modules, .venv, build artifacts), and indexes only meaningful code
- **Local Embeddings** — Uses `sentence-transformers` locally — no API calls, no rate limits, no cost
- **Vector Search** — ChromaDB stores and retrieves semantically similar code chunks instantly
- **AI-Powered Answers** — Groq LLM reads retrieved chunks and explains them in plain English
- **Source References** — Every answer shows exactly which files it pulled from
- **Conversation History** — Sidebar tracks all your questions for the session, click any to revisit
- **Persistent Index** — ChromaDB persists to disk so you only ingest once per project

---

## 🏗️ Architecture

```
User Question
      │
      ▼
Embed with sentence-transformers (local)
      │
      ▼
Search ChromaDB for top 10 similar chunks
      │
      ▼
Send chunks + question to Groq LLM
      │
      ▼
Answer + Source Files → React UI
```

This pattern is called **RAG (Retrieval Augmented Generation)** — instead of relying on an LLM's training data, we retrieve relevant context at query time and ground the answer in actual code.

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | React + Vite | Fast, component-based UI |
| Backend | FastAPI | Async Python API server |
| Embeddings | sentence-transformers (`all-MiniLM-L6-v2`) | Local, free, no rate limits |
| Vector DB | ChromaDB | Simple, persistent, no setup |
| LLM | Groq (`llama-3.1-8b-instant`) | Fast inference, generous free tier |

---

## ⚙️ Setup & Installation

### Prerequisites
- Python 3.10+
- Node.js 18+
- Groq API key (free at [console.groq.com](https://console.groq.com))

### Backend

```bash
# Clone the repo
git clone https://github.com/yourusername/ai-codebase-explainer
cd ai-codebase-explainer/backend

# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Install dependencies
pip install fastapi uvicorn chromadb sentence-transformers langchain-text-splitters groq python-dotenv

# Set your API key
export GROQ_API_KEY="your-groq-api-key"

# Start the server
uvicorn main:app --reload
```

### Frontend

```bash
cd ../frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 📖 Usage

1. **Ingest** — Enter the absolute path to any code project and click Ingest
2. **Wait** — The pipeline loads files, chunks them, embeds them locally, and stores in ChromaDB
3. **Ask** — Type any question about the codebase and press Enter
4. **Explore** — Click previous questions in the sidebar to revisit answers

### Example Questions
- *"What does this project do?"*
- *"Where is authentication handled?"*
- *"How does the database connect to the API?"*
- *"What are all the API endpoints?"*
- *"Explain the main data flow"*

---

## 📁 Project Structure

```
ai-codebase-explainer/
├── backend/
│   ├── main.py              # FastAPI server, /ingest and /query endpoints
│   ├── load_codebase.py     # RAG pipeline — load, chunk, embed, store, query
│   └── chroma_db/           # Persisted vector database (gitignored)
└── frontend/
    ├── src/
    │   └── App.jsx          # React UI — VS Code-inspired dark theme
    └── package.json
```

---

## 🧩 How It Works

### Ingestion Pipeline
1. **Load** — `os.walk()` recursively reads all code files, skipping build artifacts and dependencies
2. **Chunk** — `RecursiveCharacterTextSplitter` splits files into 500-char chunks with 100-char overlap, preserving function boundaries
3. **Embed** — `sentence-transformers` converts each chunk to a 384-dimensional vector locally
4. **Store** — ChromaDB indexes all vectors with metadata (file path) for fast retrieval

### Query Pipeline
1. **Embed** — The question is converted to a vector using the same local model
2. **Retrieve** — ChromaDB finds the top 10 most semantically similar code chunks
3. **Generate** — Groq LLM receives the chunks + question and generates a grounded answer
4. **Return** — Answer + source file paths are returned to the UI

---

## 🔑 Environment Variables

| Variable | Description |
|----------|-------------|
| `GROQ_API_KEY` | Your Groq API key from console.groq.com |

---


