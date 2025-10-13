Khan Academy Clone (MVP)

Overview
- Backend: Flask + SQLite + JWT
- Frontend: Static HTML/CSS/JS served by Flask
- Features:
  - Register/Login
  - Course listing and details
  - Lessons with embedded videos + content
  - Multiple-choice exercises
  - Progress tracking when all lesson exercises are answered correctly

Quick Start
1) Install dependencies
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt

2) Run the server
   python backend/app.py
   # Backend creates db.sqlite and seeds an example course
   # Open http://localhost:8000

Project Structure
- backend/app.py - Flask app, models, API, and seeding
- frontend/index.html - UI
- frontend/styles.css - UI styles
- frontend/app.js - UI logic
- requirements.txt - Python dependencies

Notes
- JWT secrets default for local dev; set SECRET_KEY and JWT_SECRET_KEY env vars for production.
- Database is SQLite (db.sqlite). You can replace DATABASE_URL env var with another SQLAlchemy connection string.