import os
def load_codebase(codebase_path): 
    l=[]
    allowed_extensions = ['.py', '.js', '.ts', '.html', '.css','.md', '.txt', '.jsx', '.tsx']
    for root,dirs,files in os.walk(codebase_path):
        dirs[:] = [d for d in dirs if d not in ["node_modules", "__pycache__", ".venv", ".git", "venv", ".env", "dist", "build", ".next", "coverage", ".cache", "tmp", ".idea", ".vscode"]]
        for i in files:
            if os.path.getsize(os.path.join(root, i)) > 100_000:
                continue
            _, ext = os.path.splitext(i)
            if ext not in allowed_extensions:
                continue
            try:
                data=open(os.path.join(root,i), 'r', encoding='utf-8').read()
                l.append({"Path":os.path.join(root,i),"Content":data})
            except:
                print(f"{i} cant be read")
    return l


from langchain_text_splitters import RecursiveCharacterTextSplitter

def chunk_codebase(l):
    chunked_list=[]
    model=RecursiveCharacterTextSplitter(chunk_size=500,chunk_overlap=100)
    for i in l:
        data=model.split_text(i["Content"])
        for j in data:
            chunked_list.append({"Path":i["Path"],"Content":j})
    return (chunked_list)


from sentence_transformers import SentenceTransformer

def embed_chunks(chunks):
    model = SentenceTransformer('all-MiniLM-L6-v2')
    contents = [i["Content"] for i in chunks]
    embeddings = model.encode(contents)
    for i, chunk in enumerate(chunks):
        chunk["Embedding"] = embeddings[i].tolist()
    return chunks

import chromadb

def store_in_chromadb(chunks):
    client = chromadb.PersistentClient(path="./chroma_db")
    try:
        client.delete_collection(name="codebase")
    except:
        pass
    collection = client.get_or_create_collection(name="codebase")
    documents = [i["Content"] for i in chunks]
    ids=["chunk_"+str(i) for i in range(len(chunks))]
    metadatas = []
    for i in chunks:
        path_lower = i["Path"].lower()
        is_admin_only = "config" in path_lower or "secrets_handling" in path_lower or "admin" in path_lower
        metadatas.append({"path": i["Path"], "admin_only": is_admin_only})
    embeddings = [i["Embedding"] for i in chunks]
    collection.add(ids=ids,embeddings=embeddings,documents=documents,metadatas=metadatas)
    return collection

from groq import Groq

def query_codebase(question, collection, role: str = "employee"):
    model = SentenceTransformer('all-MiniLM-L6-v2')
    vector = model.encode(question).tolist()
    
    where_filter = None if role == "admin" else {"admin_only": False}
    query = collection.query(query_embeddings=[vector], n_results=10, where=where_filter)
    query_results = query["documents"][0]
    source_files = list(set([m["path"] for m in query["metadatas"][0]]))  # unique file paths
    
    api_key = os.environ.get("GROQ_API_KEY", "")
    if not api_key:
        return {"answer": "GROQ_API_KEY is missing from environment. Please set GROQ_API_KEY to query.", "sources": source_files}
        
    client = Groq(api_key=api_key)
    response = client.chat.completions.create(
        model="openai/gpt-oss-20b",
        messages=[{"role": "user", "content": f"Here is some code: {query_results}. Question: {question}. Answer:"}]
    )
    return {"answer": response.choices[0].message.content, "sources": source_files}







