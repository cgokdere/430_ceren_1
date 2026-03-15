# Frontend — HEALTH-AI ML Visualization Tool

Multi-page frontend for the 7-step ML pipeline. Each step is a separate HTML page; navigation is done via links (no SPA).

## Structure

```
frontend/
├── index.html      ← Step 1: Clinical Context (entry point)
├── step2.html      ← Step 2: Data Exploration (upload, Column Mapper)
├── step3.html      ← Step 3: Data Preparation (gate: requires schema saved on Step 2)
├── step4.html      ← Step 4: Model & Parameters
├── step5.html      ← Step 5: Results
├── step6.html      ← Step 6: Explainability
├── step7.html      ← Step 7: Ethics & Bias (certificate download)
├── css/
│   └── styles.css  ← Shared styles (themes, layout, components)
├── js/
│   └── shared.js   ← Theme, accessibility, domain switcher, confirm dialog, Column Mapper save, reset
└── README.md       ← This file
```

## Nasıl çalıştırılır (backend + frontend birlikte)

1. **Backend (API):** Bir terminalde:
   ```bash
   cd backend && bash run.sh
   ```
   Adres: http://127.0.0.1:8000

2. **Frontend (arayüz):** Başka bir terminalde:
   ```bash
   # Proje kökünden (html/)
   ./run-frontend.sh
   # veya: cd frontend && python3 -m http.server 5500
   ```
   Sonra tarayıcıda aç: **http://localhost:5500**

Frontend sayfası (Step 1–7) böyle görünür; API istekleri otomatik olarak backend’e (8000) gider.

Sadece dosyayı açmak: `frontend/index.html` dosyasını tarayıcıda File → Open ile açabilirsin, ancak API çağrıları için backend’in çalışıyor olması ve mümkünse frontend’in bir sunucudan (http://localhost:5500) açılması önerilir.

## Navigation

- **Stepper:** Each step is a link (`index.html`, `step2.html`, … `step7.html`). The current page’s step is highlighted (`.active`); completed steps use `.done`.
- **Next / Previous:** Footer buttons are `<a href="stepN.html">` or `index.html` for step 1.
- **Step 3 gate:** Step 3 checks `localStorage.healthAI_schemaOK`. If not set (Column Mapper not saved on Step 2), the browser redirects to `step2.html`.

## Persistence (localStorage)

- `heathAI_theme` — theme (nature, light, dark, neon)
- `healthAI_domain` — selected clinical domain
- `healthAI_schemaOK` — set when user saves Column Mapper on Step 2; required to access Step 3
- `heathAI_textSizeLarge` — accessibility text size

## Sibling folders

- **backend/** — FastAPI REST API (training, prediction, preprocessing, certificate)
- **ml/** — scikit-learn model implementations (KNN, SVM, DT, RF, LR, NB)
