# InvigiAI — Intelligent Examination Monitoring System

[![FastAPI](https://img.shields.io/badge/ML_Service-FastAPI_2.0-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React_18_%7C_Vite_8-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js_%7C_Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Socket.IO](https://img.shields.io/badge/Real--Time-Socket.IO_4.8-010101?logo=socketdotio&logoColor=white)](https://socket.io/)
[![YOLOv11](https://img.shields.io/badge/Object_Detection-YOLOv11-FF6F00?logo=ultralytics&logoColor=white)](https://docs.ultralytics.com/)
[![MediaPipe](https://img.shields.io/badge/Pose_Estimation-MediaPipe_Heavy-0078D4?logo=google&logoColor=white)](https://developers.google.com/mediapipe)
[![Scikit-Learn](https://img.shields.io/badge/Anomaly_Detector-Isolation_Forest-F7931E?logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)

InvigiAI is an end-to-end, multi-modal automated exam proctoring and candidate behavioral analysis system. It combines real-time full-body landmark estimation, temporal joint micro-motion dynamics, unsupervised anomaly detection, YOLOv11 prohibited object recognition, and WebRTC dual-camera feeds into a single unified proctoring console.

---

## System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend (React 18 + Vite 8)"]
        Cam1["Camera 01 (Primary WebRTC)"]
        Cam2["Camera 02 (Secondary Stream)"]
        MonCtx["MonitoringContext (Persistent Stream & Loop)"]
        HUD["Canvas HUD Overlay (Skeleton + BBoxes)"]
        Dash["Dashboard & Session List (Real-Time)"]
    end

    subgraph NodeBackend ["Backend Gateway (Node.js :5000)"]
        Sock["Socket.IO Server (WebSockets)"]
        AlertDebounce["Debounce Cache (4s Title Gate)"]
        DBStore["Dual-Mode Storage (MongoDB / store.json)"]
    end

    subgraph PythonML ["ML Microservice (FastAPI :8000)"]
        Pose["MediaPipe PoseLandmarker (33 Landmarks)"]
        VisGate["Visibility-Gated Motion Engine"]
        IsoForest["Trained Isolation Forest + StandardScaler"]
        YOLO["YOLOv11 Object Detector (CPU Optimized)"]
        Fusion["Signal Fusion & Rules Engine"]
    end

    Cam1 --> MonCtx
    Cam2 --> MonCtx
    MonCtx -->|"Base64 Frames (~2 FPS)"| Sock
    Sock -->|"Proxy /detect Payload"| PythonML
    PythonML --> Pose
    Pose --> VisGate
    VisGate --> IsoForest
    PythonML --> YOLO
    IsoForest & YOLO & Pose --> Fusion
    Fusion -->|"Analysis Dict + Alerts"| Sock
    Sock --> AlertDebounce
    AlertDebounce -->|"alert:new, session:updated"| Dash
    Sock -->|"Acknowledgment Data"| HUD
```

---

## Core Capabilities

### 1. Human Pose Estimation & Head Orientation
- **Engine**: Google MediaPipe `PoseLandmarker` (`pose_landmarker_heavy.task`) with CLAHE contrast preprocessing.
- **Keypoints**: 33 full-body anatomical landmarks tracked simultaneously.
- **Gaze & Head Pose**: Dynamic yaw/pitch estimation based on inter-shoulder triangulation to detect candidate turning (`Looking Away` left/right or gazing down towards lap/desk).

### 2. Visibility-Gated Micro-Motion Dynamics
- **Sliding Window**: 15-frame temporal queue analyzing differential speed across 7 critical joints (`NOSE`, `SHOULDERS`, `ELBOWS`, `WRISTS`).
- **Occlusion Safeguard**: When hands/wrists are resting below the desk out of the webcam frame, visibility gating automatically enforces baseline calm desk telemetry, completely eliminating camera-sensor false positives.
- **Classification**: Automatically categorizes movements into `Steady / Focused`, `Normal Writing Motion`, `Elevated Fidgeting`, and `High / Rapid Movement`.

### 3. Behavioral Anomaly Detection (Isolation Forest)
- **Model**: Trained Scikit-Learn `IsolationForest` pipeline normalized through `StandardScaler`.
- **Feature Vector**: Evaluates 10 normalized temporal dimensions:
  1. `left_wrist_face_dist`
  2. `right_wrist_face_dist`
  3. `min_wrist_dist`
  4. `mean_wrist_dist`
  5. `wrist_dist_diff`
  6. `left_wrist_mean_speed`
  7. `right_wrist_mean_speed`
  8. `left_elbow_mean_speed`
  9. `right_elbow_mean_speed`
  10. `nose_mean_speed`
- **Output**: Outputs continuous anomaly decision function and calibrated confidence score ($0\% - 100\%$).

### 4. YOLOv11 Prohibited Object Detection
- **Model**: Ultralytics YOLOv11 Nano (`yolo11n.pt`) executing in under $\sim 85\text{ms}$ on CPU.
- **Target Classes**: Actively identifies and generates critical proctoring infractions for:
  - **Cell Phones**: Bounding boxes tagged in red with real-time confidence scores.
  - **Books & Reading Material**: Unauthorized study notes or cheat sheets.
  - **Secondary Laptops & Screens**: External displays or secondary machines.
  - **Multiple Candidates**: Flags when more than one person enters the camera field.

### 5. Persistent Background Proctoring & Multi-Camera Invite Rooms
- Detection streams, WebRTC connections, and the ML frame-capture loop live in a persistent root `MonitoringContext`.
- **Non-blocking Navigation**: Switching between **Live Monitoring**, **Dashboard**, **Alerts**, or **Reports** does *not* interrupt monitoring. Frames are continuously processed, real-time alerts continue to broadcast, and sessions maintain `Active Monitoring` until the proctor explicitly clicks **Stop Detection**.
- **Shareable Invite Links**: Each camera room generates a shareable invite link (`/live-monitoring?room=<code>`). Locally, `localhost` is automatically resolved to your PC's LAN IPv4 address for mobile testing; in production, it uses the active deployed frontend origin or `CLIENT_URL`.

### 6. Authentication, Recovery & Legal Compliance
- **UID & Indian Phone Auth**: Institutional UID (`INV-XXX`), Indian mobile format (`+91 XXXXX XXXXX`), email, and bcrypt-hashed passwords.
- **Forgot & Reset Password**: Time-limited (15-minute) SHA-256 hashed reset tokens delivered via `nodemailer` SMTP (or local fallback preview link when SMTP is unconfigured).
- **Guest Browsing & Action Guard**: Unauthenticated visitors can browse main sections and legal pages, while clicking interactive features triggers a Login/Register modal; **Settings** is visible only when logged in.
- **Legal Pages**: Footer links to **Terms and Conditions** and **Privacy Policy** with real-time `Last Updated` dates.

---

## Repository Structure

```
InvigiAI/
├── ml-service/                  # Python FastAPI ML Microservice (:8000)
│   ├── models/                  # Production Weights & Pipelines
│   │   ├── anomaly_model.pkl    # Trained Isolation Forest
│   │   ├── scaler.pkl           # Fitted StandardScaler
│   │   ├── feature_cols.pkl     # Aligned 10-feature column names
│   │   ├── pose_landmarker_heavy.task # MediaPipe Pose Model
│   │   └── yolo11n.pt           # YOLOv11 Object Detection Weights
│   ├── src/                     # Core Inference Pipelines
│   │   ├── main.py              # FastAPI Entrypoint & CORS Config
│   │   ├── live_monitor.py      # /detect & /reset REST Endpoints
│   │   ├── pose_extractor.py    # MediaPipe Landmark, One-Euro & PnP Head Pose
│   │   ├── feature_engineering.py# Temporal Motion & Feature Vectorizer
│   │   ├── anomaly_detector.py  # Isolation Forest Predictor
│   │   ├── object_detector.py   # YOLOv11 Object Detection
│   │   ├── rules.py             # Proctoring Heuristics Engine
│   │   └── fusion.py            # Multi-Modal Signal Fusion
│   └── venv/                    # Isolated Python 3.12 Virtual Environment
│
├── backend/                     # Node.js Express Gateway (:5000)
│   ├── data/
│   │   └── store.json           # Atomic Local JSON Store (Zero-Config Fallback)
│   ├── src/
│   │   ├── server.js            # Express & HTTP Server Bootstrap
│   │   ├── config/              # MongoDB Atlas & localStore Fallback Layer
│   │   ├── controllers/         # Auth, Session, and Alert Controllers
│   │   ├── models/              # Mongoose Schemas (User, Session, Alert)
│   │   ├── routes/              # RESTful API Endpoints
│   │   ├── services/            # Axios ML Client & Nodemailer Email Service
│   │   └── sockets/             # Socket.IO Gateway & WebRTC Signaling
│   └── package.json
│
├── frontend/                    # React 18 SPA (:3000)
│   ├── public/
│   │   └── _redirects           # SPA Rewrite Rule (Netlify / Cloudflare Pages)
│   ├── src/
│   │   ├── components/          # VideoFeed, Navbar, Footer, AuthPromptModal, AlertPanel, SessionList
│   │   ├── context/             # SocketContext & Persistent MonitoringContext
│   │   ├── pages/               # Dashboard, LiveMonitoring, Alerts, Reports, Settings, Auth & Legal Pages
│   │   └── App.jsx              # AppShell & Route Declarations
│   ├── vercel.json              # SPA Rewrite Rule (Vercel)
│   ├── vite.config.js           # Vite 8 & LAN Host Configuration
│   └── package.json
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **Python**: 3.12.x
- **Webcam**: Standard USB or built-in webcam
- **Git**

---

### Step 1: Start the ML Service (Port 8000)

Open a terminal and navigate to `ml-service/`:

```powershell
cd ml-service
.\venv\Scripts\python.exe -m uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

*Verify ML Health Check*: Open `http://localhost:8000/health` in your browser. You should receive:
```json
{
  "ok": true,
  "service": "InvigiAI ML Service",
  "models": {
    "pose": "MediaPipe PoseLandmarker",
    "micro_motion": "Differential Velocity Engine",
    "anomaly": "Isolation Forest (StandardScaler)"
  }
}
```

---

### Step 2: Start the Backend Gateway (Port 5000)

Open a second terminal and navigate to `backend/`:

```powershell
cd backend
npm install
npm run dev
```

*Note on Database*: The backend connects to **MongoDB Atlas** or local MongoDB (`MONGODB_URI` in `backend/.env`). If MongoDB is unreachable, it **automatically falls back to the embedded local JSON store** (`backend/data/store.json`).

---

## Production Deployment (Free Tier)

1. **Database — MongoDB Atlas (M0 Free Tier)**:
   - Create a cluster, whitelist network access, and set `MONGODB_URI` in `backend/.env` (without `< >` around the password, e.g. `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/invigi_ai?retryWrites=true&w=majority`).
2. **ML Service — Hugging Face Spaces (Docker Space, 16 GB RAM Free)**:
   - Deploy `ml-service/` on port `7860` (`uvicorn src.main:app --host 0.0.0.0 --port 7860`), ensuring `ultralytics` is included alongside `requirements.txt`.
3. **Backend — Render (Free Web Service)**:
   - Deploy `backend/` (`npm install` / `npm start`) with environment variables:
     - `MONGODB_URI`, `JWT_SECRET`
     - `CLIENT_URL=https://<your-frontend-domain>` (supports comma-separated origins)
     - `ML_SERVICE_URL=https://<your-ml-space>.hf.space`
     - Optional SMTP for Forgot Password emails: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
4. **Frontend — Vercel / Cloudflare Pages (Free HTTPS)**:
   - Deploy `frontend/` (`npm run build`, output `dist/`) with:
     - `VITE_API_URL=https://<your-backend>.onrender.com`
     - `VITE_SOCKET_URL=https://<your-backend>.onrender.com`
   - [vercel.json](file:///c:/Users/HP/Documents/InvigiAI/frontend/vercel.json) and [\_redirects](file:///c:/Users/HP/Documents/InvigiAI/frontend/public/_redirects) are included so shared invite links (`/live-monitoring?room=CODE`) and reset-password links (`/reset-password?token=...`) open directly without 404 errors.

---

### Step 3: Start the Frontend Application (Port 3000)

Open a third terminal and navigate to `frontend/`:

```powershell
cd frontend
npm install
npm run dev
```

Open your browser to:
```
http://localhost:3000
```

---

## Operating the System

1. Navigate to **Live Monitoring** (`http://localhost:3000/live-monitoring`).
2. Click **Start Detection** on **Camera 01**:
   - The camera indicator turns green (**Live**).
   - The MediaPipe 33-joint skeleton renders on top of the live feed.
   - The HUD displays:
     - **Pose Estimation**: Landmark count and Head orientation status (`forward`, `looking_left`, `looking_right`, `looking_down`).
     - **Behavioral Anomaly**: Decision score and confidence percentage.
     - **Micro-Motion Analysis**: Activity speed levels (`Steady / Focused`, `Normal Writing Motion`, `Elevated Fidgeting`, `High / Rapid Movement`).
3. **Switch Sections**:
   - Click over to **Dashboard**, **Alerts**, or **Reports**.
   - Monitoring continues in the background without dropping frames.
   - Any suspicious movement, absent student, or phone introduction will automatically pop up in **Recent Alerts** in real time.
4. **End Session**:
   - Return to **Live Monitoring** and click **Stop Detection**.
   - The camera stream releases and the session transitions to `Completed` with recorded timestamps in the **Session List**.

---

## API & WebSocket Specification

### ML Microservice (`http://localhost:8000`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Reports service status and active neural network models |
| `POST` | `/detect` | Ingests base64 frame; returns pose, motion, anomaly, YOLO objects, and fused alerts |
| `POST` | `/reset` | Flushes temporal sliding window buffer for a camera stream |

### Backend REST API (`http://localhost:5000`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Registers a new account (`INV-XXX` UID, name, email, `+91` phone, password) |
| `POST` | `/api/auth/login` | Authenticates user and returns JWT token + profile |
| `POST` | `/api/auth/forgot-password` | Sends a 15-minute password reset link to the user's email |
| `POST` | `/api/auth/reset-password` | Resets account password using a valid reset token |
| `GET` / `PUT` | `/api/auth/me` | Fetches or updates logged-in user profile and password |
| `GET` | `/api/alerts` | Fetches historical alert log (sorted descending) |
| `DELETE` | `/api/alerts` | Clears all alert records |
| `GET` | `/api/sessions` | Lists proctoring sessions |
| `DELETE` | `/api/sessions` | Clears completed sessions |
| `PATCH` | `/api/sessions/:id` | Updates session status (`active`, `completed`) |

### Real-Time WebSocket Events (Socket.IO)

| Event Name | Direction | Payload |
| :--- | :--- | :--- |
| `frame:analyze` | Client $\rightarrow$ Server | `{ image: "<base64>", camera_id: "camera-1", session_id: "..." }` |
| `alert:new` | Server $\rightarrow$ Client | `{ title, subtitle, severity, confidence, time }` |
| `session:start` | Client $\rightarrow$ Server | `{ camera_id: "camera-1", name: "Camera 01 Live Proctoring" }` |
| `session:stop` | Client $\rightarrow$ Server | `{ camera_id: "camera-1", session_id: "..." }` |
| `session:updated` | Server $\rightarrow$ Client | Updated session object with `{ status: "completed", endedAt: "..." }` |
| `peer:signal` | Bidirectional | WebRTC signaling data exchange for remote secondary cameras |

---

## Technology Stack

- **Computer Vision & Inference**: MediaPipe, Ultralytics YOLOv11, OpenCV (CLAHE), Scikit-Learn, NumPy, Pandas.
- **Web Services**: FastAPI, Uvicorn, Axios, Express, Socket.IO.
- **Client Application**: React 18, Vite 8, Tailwind CSS, Lucide / React Icons, Recharts, Simple-Peer.
- **Persistence**: MongoDB with Mongoose ODM + Atomic Fallback File Store (`store.json`).

---

## License

This project is licensed under the MIT License. See `LICENSE` for details.
