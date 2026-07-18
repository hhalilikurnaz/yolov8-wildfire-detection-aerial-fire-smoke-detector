# Drone Fire Watch

**Case Study** — Aerial fire and smoke detection with a custom YOLOv8-L model, FastAPI inference service, and an operations dashboard for emergency response.

**Stack:** YOLOv8-L · PyTorch · FastAPI · React (Vite) · Streamlit · OpenWeatherMap · Docker

---

## Problem

Wildfires escalate in minutes. Early detection and reliable reporting directly affect response time and containment success. Existing monitoring approaches often fall short:

- Visual surveillance does not scale across large or remote areas.
- Fire and smoke are easy for humans to miss under stress, distance, or poor visibility.
- A detection alone is not enough — responders also need **location** and **wind context** to assess spread risk.

What is needed is an end-to-end system that detects fire and smoke in imagery, exposes results through a clean API, and presents actionable information to both field reporters and operations teams.

---

## Solution

Drone Fire Watch is a computer-vision pipeline that turns aerial or field images into structured fire/smoke alerts with operational context.

| Layer | Responsibility |
|--------|----------------|
| **YOLOv8-L (`best.pt`)** | Custom-trained detector for `fire` and `smoke` on the D-Fire dataset (21K+ images) |
| **FastAPI** | Image upload → inference → structured JSON (`detected`, `type`, `confidence`, bounding boxes) |
| **Streamlit** | Field reporting UI: upload/camera, detection output, EXIF GPS map, wind conditions |
| **React — Drone Fire Watch** | Operations dashboard: live monitoring view, image analysis, confidence-based alarms, stats, and alert history |

### Architecture

```
Image (upload / camera / aerial feed)
              │
              ▼
     FastAPI  POST /predict
              │
              ▼
         YOLOv8-L
     boxes · class · confidence
              │
       ┌──────┴──────┐
       ▼             ▼
 React dashboard   Streamlit reporter
 (alarms · logs)   (GPS map · wind)
```

### Capabilities

- Custom YOLOv8-L fire and smoke object detection
- Structured inference API consumable by multiple clients
- Bounding-box overlays and confidence scoring on the dashboard
- EXIF GPS → interactive map (Folium)
- Location-aware wind speed, direction, and gust via OpenWeatherMap
- Audible alarm when detection confidence exceeds the configured threshold (0.50)
- Alert statistics and recent event log for operators

---

## Engineering Decisions

### Why YOLOv8-L

Single-stage detectors deliver near real-time inference with strong accuracy. Lighter YOLO variants improve latency, but in a safety-critical domain **missed detections are costly**. YOLOv8-L was chosen as a deliberate accuracy-first tradeoff.

**Training summary**

| Setting | Value |
|---------|--------|
| Base weights | `yolov8l.pt` |
| Dataset | [D-Fire](https://github.com/gaiasd/DFireDataset) |
| Classes | fire, smoke |
| Epochs | ~100 |
| Image size | 640 |
| Batch size | 10 |
| Results | Precision / Recall / mAP50 ≈ 0.80 |

### Why a dedicated FastAPI service

Running Ultralytics/PyTorch inside every UI process does not scale. A separate inference service:

- lets Streamlit and React share one model process,
- documents the contract via OpenAPI (`/docs`),
- deploys independently with Docker / Heroku-style containers.

The API returns **structured JSON**, not a pre-rendered image, so clients can draw boxes, drive alarms, and keep their own UI logic.

### Why two frontends

| Client | Use case |
|--------|----------|
| **Streamlit** | One-shot field report — capture or upload a photo, get detection + GPS + wind |
| **React dashboard** | Continuous operations view — monitoring status, alarms, stats, alert history |

Separating citizen/field reporting from the ops console keeps each interface focused on a single job.

### Other design choices

- **Confidence threshold at 0.50** — balances alert noise against missed events
- **CORS-enabled API + Vite proxy** — clean local split between React (`:3000`) and API (`:8000`)
- **GPS + weather enrichment** — turns raw CV output into something responders can act on
- **Containerized backend/frontend** — reproducible deploy path for demo and evaluation

---

## What We Learned

1. **Detection without context is incomplete.** Bounding boxes matter; location and wind make them operational.
2. **A stable API contract is the product boundary.** Structured JSON let us evolve UIs without retraining or rewrapping the model.
3. **Accuracy beats raw speed in this domain.** Choosing YOLOv8-L over a nano/small variant was the right call for wildfire reliability.
4. **Role-specific UIs outperform a one-size-fits-all screen.** Field reporting and operations monitoring have different workflows and deserve separate interfaces.
5. **Decoupling inference from presentation pays off.** A dedicated FastAPI layer kept model serving portable across Streamlit, React, and container deploys.

---

## Repository Layout

```
├── WildfireApp/
│   ├── Backend_FastAPI+Model/    # FastAPI inference service + trained weights
│   ├── Frontend_StreamlitWebApp/ # Field reporting UI (GPS + weather)
│   └── scores_model/             # Training metrics and evaluation plots
└── frontend/                     # React — Drone Fire Watch dashboard
```

## Quick Start

```bash
# Inference API
cd WildfireApp/Backend_FastAPI+Model
pip install -r requirements.txt
uvicorn api:app --reload --port 8000

# Operations dashboard
cd frontend
npm install
npm run dev
```

For the Streamlit reporter:

```bash
cd WildfireApp/Frontend_StreamlitWebApp
pip install -r requirements.txt
streamlit run streamlit.py
```

Configure the OpenWeatherMap API key via environment / app config before using weather enrichment.

---

## References

- [D-Fire Dataset](https://github.com/gaiasd/DFireDataset) — Venâncio et al., *Neural Computing and Applications*, 2022
- [Ultralytics YOLOv8](https://github.com/ultralytics/ultralytics)
- Base application reference: [WildfireApp](https://github.com/Anasmgs/WildfireApp)

---

*Graduation project case study — Drone Fire Watch / Aerial Detection System*
