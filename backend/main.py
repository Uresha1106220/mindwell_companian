import os
import sqlite3
import time
import re
import tempfile
from pathlib import Path
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

app = FastAPI(title="MindWell Sentiment Diary API")

BASE_DIR = Path(__file__).resolve().parent

# Check if directory is writable; if not, use /tmp (Vercel Serverless environment)
try:
    test_file = BASE_DIR / ".write_test"
    test_file.touch()
    test_file.unlink()
    IS_WRITABLE = True
except Exception:
    IS_WRITABLE = False

if not IS_WRITABLE or os.environ.get("VERCEL"):
    TEMP_DIR = Path(tempfile.gettempdir())
    DB_PATH = TEMP_DIR / "diary.db"
else:
    DB_PATH = BASE_DIR / "diary.db"

# Database Init
def init_db():
    conn = sqlite3.connect(str(DB_PATH))
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT,
            content TEXT,
            mood TEXT,
            sentiment_score REAL,
            keywords TEXT
        )
    """)
    conn.commit()
    conn.close()

try:
    init_db()
except Exception as e:
    print(f"DB Init warning: {e}")

def get_db():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn

# Sentiment Dictionaries
POSITIVE_WORDS = {
    "happy", "joy", "peace", "calm", "excited", "glad", "relaxed", "good", 
    "great", "wonderful", "awesome", "proud", "hopeful", "grateful", 
    "love", "content", "blessed", "satisfied", "cheerful", "energetic"
}

NEGATIVE_WORDS = {
    "sad", "angry", "anxious", "worried", "stressed", "lonely", "hurt", 
    "depressed", "frustrated", "tired", "scared", "fear", "bad", "terrible", 
    "awful", "pain", "crying", "guilty", "disappointed", "hopeless"
}

def analyze_diary_sentiment(text: str) -> dict:
    words = re.findall(r'\b[a-zA-Z]{3,15}\b', text.lower())
    
    pos_matches = [w for w in words if w in POSITIVE_WORDS]
    neg_matches = [w for w in words if w in NEGATIVE_WORDS]
    
    pos_count = len(pos_matches)
    neg_count = len(neg_matches)
    total_matches = pos_count + neg_count
    
    # Calculate score between -1.0 (very negative) and 1.0 (very positive)
    if total_matches > 0:
        score = (pos_count - neg_count) / total_matches
    else:
        score = 0.0
        
    # Classify Mood Category
    if score >= 0.3:
        mood = "Positive"
        advice = "Fantastic! You are experiencing a state of well-being. Document what contributed to this positive state so you can recreate it later."
        exercises = ["Gratitude Journaling (write down 3 specific things you appreciate right now)", "Share the positive vibes: call a close friend or family member."]
    elif score <= -0.3:
        # Check what words were dominant to give specific guidance
        if any(w in ["anxious", "stressed", "worried", "scared"] for w in neg_matches):
            mood = "Anxious"
            advice = "You're feeling anxious or overwhelmed. Let's focus on grounding your thoughts."
            exercises = ["Box Breathing (4s inhale, 4s hold, 4s exhale, 4s hold)", "5-4-3-2-1 Grounding exercise (identify items in your room)."]
        elif any(w in ["angry", "frustrated"] for w in neg_matches):
            mood = "Angry"
            advice = "Anger represents unmet expectations or boundary violations. Take a step back before acting."
            exercises = ["Vigorous exercise or a brisk 10-minute walk", "Write a 'burn letter' expressing raw anger, then tear it up."]
        else:
            mood = "Negative/Sad"
            advice = "It's okay to feel down. Allow yourself to experience these emotions without judgment."
            exercises = ["Self-Compassion pause: speak to yourself like a kind friend", "Light physical stretching or drinking a warm cup of herbal tea."]
    else:
        mood = "Neutral"
        advice = "Your emotional state is balanced today. Use this neutral space to engage in mindfulness habits."
        exercises = ["Body scan meditation: focus attention from toe to head", "Mindful walk: observe surroundings without analytical thoughts."]
        
    # Extract unique emotional keywords for visualization tags
    keywords = list(set(pos_matches + neg_matches))
    
    return {
        "score": round(score, 2),
        "mood": mood,
        "advice": advice,
        "exercises": exercises,
        "keywords": keywords
    }

class JournalRequest(BaseModel):
    content: str
    date: Optional[str] = None # Format YYYY-MM-DD

@app.post("/api/entries")
def create_entry(payload: JournalRequest):
    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="Journal entry content cannot be empty.")
        
    entry_date = payload.date if payload.date else time.strftime("%Y-%m-%d")
    
    analysis = analyze_diary_sentiment(payload.content)
    keywords_str = ",".join(analysis["keywords"])
    
    # Save to SQLite
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO entries (date, content, mood, sentiment_score, keywords)
        VALUES (?, ?, ?, ?, ?)
    """, (entry_date, payload.content, analysis["mood"], analysis["score"], keywords_str))
    conn.commit()
    conn.close()
    
    return {
        "date": entry_date,
        "content": payload.content,
        "mood": analysis["mood"],
        "sentiment_score": analysis["score"],
        "advice": analysis["advice"],
        "exercises": analysis["exercises"],
        "keywords": analysis["keywords"]
    }

@app.get("/api/entries")
def get_entries():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM entries ORDER BY date ASC, id ASC")
    rows = cursor.fetchall()
    conn.close()
    
    result = []
    for r in rows:
        result.append({
            "id": r["id"],
            "date": r["date"],
            "content": r["content"],
            "mood": r["mood"],
            "sentiment_score": r["sentiment_score"],
            "keywords": r["keywords"].split(",") if r["keywords"] else []
        })
    return result

@app.delete("/api/entries/{entry_id}")
def delete_entry(entry_id: int):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM entries WHERE id = ?", (entry_id,))
    conn.commit()
    conn.close()
    return {"message": "Journal entry permanently cleared."}

from pathlib import Path
BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"
if not FRONTEND_DIR.exists():
    FRONTEND_DIR = BASE_DIR / "frontend"

if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
