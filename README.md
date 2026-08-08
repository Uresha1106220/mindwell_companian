# MindWell - Mental Health Sentiment Journal & Mindfulness Companion

MindWell is a mental health journaling dashboard. It processes user journals using a local rules-based NLP sentiment analyzer, tracks emotional trends over time on interactive line graphs, recommends personalized mindfulness exercises, and features a local ambient sound machine that synthesizes binaural beats and ocean/rain frequencies directly inside the browser using the HTML5 Web Audio API.

## Key Features
- **Local Sentiment Analyzer**: Evaluates diary text to compute emotional index scores (-1.0 to 1.0) and assigns mood classifications (Positive, Neutral, Anxious, Angry, Sad).
- **Web Audio Sound Synthesizer**: Native synthesizers generating relaxing frequencies offline:
  - *Rain*: Filters white noise through a custom lowpass filter node.
  - *Ocean Waves*: Modulates white noise bandwidth dynamically using a low-frequency oscillator (LFO) gain cycle.
  - *Binaural Beats*: Generates 6Hz Theta waves (Left: 200Hz, Right: 206Hz) for brainwave entrainment.
- **Mood Trend Analysis**: Plots daily sentiment indices over time using Chart.js to help identify emotional triggers and recovery patterns.
- **Habit Recommendation Engine**: Dynamically displays actionable coping strategies (like Box Breathing, Grounding, or Gratitude logs) matching the logged mood.
- **SQLite History Ledger**: Automatically archives entries in a local database with full entry management (create/read/delete).

## Technology Stack
- **Backend**: Python, FastAPI, SQLite.
- **Frontend**: HTML5, Vanilla CSS3 (calming dark gradients, sliders, cards), JavaScript, Chart.js, HTML5 Web Audio API.

## Getting Started

### Prerequisites
- Python 3.8 or higher installed.

### Setup Instructions
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the FastAPI development server:
   ```bash
   uvicorn main:app --reload
   ```
4. Open your browser and go to:
   ```text
   http://127.0.0.1:8000
   ```
5. View API docs:
   ```text
   http://127.0.0.1:8000/docs
   ```
