
from load_codebase import load_codebase, chunk_codebase, embed_chunks, store_in_chromadb,query_codebase
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()
import chromadb

client = chromadb.PersistentClient(path="./chroma_db")
try:
    collection = client.get_collection(name="codebase")
    print("Loaded existing collection from ChromaDB")
except:
    collection = None
    print("No existing collection found, please ingest first")

@app.get("/")
def root():
    return {"message": "Codebase explainer API is running"}


class IngestRequest(BaseModel):
    folder_path: str
@app.post("/ingest")
def ingest(request: IngestRequest):
    base=load_codebase(request.folder_path)
    chunked_base=chunk_codebase(base)
    embeddings=embed_chunks(chunked_base)
    global collection
    collection = store_in_chromadb(embeddings)
    return {"Number of chunks stored": len(chunked_base)}

class QueryRequest(BaseModel):
    question: str

@app.post("/query")
@app.post("/query")
def query(request: QueryRequest):
    if collection is None:
        return {"error": "Please ingest a codebase first"}
    result = query_codebase(request.question, collection)
    return {"answer": result["answer"], "sources": result["sources"]}

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # React's default port
    allow_methods=["*"],
    allow_headers=["*"],
)