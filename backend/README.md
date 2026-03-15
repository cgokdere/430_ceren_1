# Backend

REST API for the HEALTH-AI ML Visualization Tool.

**Required stack (per project brief):**
- **FastAPI** — REST API endpoints for training, prediction, preprocessing, certificate generation
- API docs available at `/docs`

**Suggested structure:**
- `main.py` — FastAPI app, routes
- `routes/` — training, prediction, preprocessing, certificate
- `services/` — business logic calling ML layer
- `models/` — Pydantic request/response models

Frontend (in `../frontend/`) calls these endpoints; ML implementations live in `../ml/`.

**Çalıştırma (sanal ortam — macOS Homebrew Python için gerekli)**

Sistem Python’u paket kurulumuna izin vermediği için backend bir **venv** içinde çalıştırılmalı.

- **Proje kökü `html/` içindeyken:**  
  `python run.py`  
  (Backend + frontend birlikte; ilk çalıştırmada `.venv` oluşturulur.)

- **Elle sadece backend çalıştırmak istersen:**  
  ```bash
  cd backend
  python3 -m venv .venv
  source .venv/bin/activate
  pip install -r requirements.txt
  uvicorn main:app --reload
  ```

API: http://localhost:8000 — Docs: http://localhost:8000/docs

**Frontend API base:** Set `window.HEALTH_AI_API_BASE = 'http://localhost:8000'` before loading `api.js` to use backend for domain context, CSV upload, and prepare stats. If unset, frontend uses local logic only.
