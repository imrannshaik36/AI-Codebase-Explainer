
import datetime
import jwt
from load_codebase import load_codebase, chunk_codebase, embed_chunks, store_in_chromadb, query_codebase
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import chromadb

SECRET_KEY = "super-secret-prototype-key"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 45

# Mock User Store
USER_DB = {
    "admin_user": {"password": "adminpassword", "role": "admin"},
    "emp_user": {"password": "emppassword", "role": "employee"}
}

security = HTTPBearer()

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        role: str = payload.get("role")
        username: str = payload.get("sub")
        if role is None or username is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token claims")
        return {"username": username, "role": role}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Could not validate credentials")

app = FastAPI()

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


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

class LoginRequest(BaseModel):
    username: str
    password: str

@app.post("/login")
def login(request: LoginRequest):
    user = USER_DB.get(request.username)
    if not user or user["password"] != request.password:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    
    expire = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": request.username,
        "role": user["role"],
        "exp": expire
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    return {"access_token": token, "token_type": "bearer", "role": user["role"]}

class IngestRequest(BaseModel):
    folder_path: str

@app.post("/ingest")
def ingest(request: IngestRequest):
    base = load_codebase(request.folder_path)
    chunked_base = chunk_codebase(base)
    embeddings = embed_chunks(chunked_base)
    global collection
    collection = store_in_chromadb(embeddings)
    return {"Number of chunks stored": len(chunked_base)}

class QueryRequest(BaseModel):
    question: str

@app.post("/query")
def query(request: QueryRequest, current_user: dict = Depends(verify_token)):
    if collection is None:
        return {"error": "Please ingest a codebase first"}
    role = current_user["role"]
    result = query_codebase(request.question, collection, role=role)
    return {"answer": result["answer"], "sources": result["sources"], "user_role": role}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=False)