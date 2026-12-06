# 🏋️ FitZone – Fitness & Nutrition Web Application

<p align="center">
  <strong>Your Personal Fitness and Nutrition Companion</strong>
</p>

FitZone is a full-stack fitness web application designed to help users explore fitness and nutrition resources through a modern web interface. It uses a separate frontend and backend architecture, with Supabase integration for database services.

## 🌐 Live Application

| Component | Link |
|---|---|
| **Live Website** | https://fitzone-74eo.onrender.com |
| **Backend API** | https://fitzone-api-j3yp.onrender.com |
| **GitHub Repository** | https://github.com/pratheekmerigala-eng/Fitzone |

## ✨ Project Features

- Modern fitness web application interface.
- Frontend and backend separation.
- Nutrition plan API.
- Nutrition plans organized by calorie values.
- Tier-based nutrition plan access.
- Contact form API for user messages.
- Backend health-check endpoint.
- Supabase integration.
- REST API architecture.
- Backend security middleware and request rate limiting.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML, CSS, JavaScript / Frontend framework | User interface |
| Node.js | Backend runtime |
| Express.js | REST API development |
| Supabase | Database and backend services |
| Postman | API testing |
| Render | Application deployment |
| Git & GitHub | Version control |

## 🏗️ Project Architecture

The application follows a frontend-backend architecture.

```text
FitZone/
│
├── fitzone/
│   │
│   ├── frontend/
│   │
│   ├── backend/
│   │   ├── src/
│   │   │   ├── config/
│   │   │   ├── middleware/
│   │   │   ├── routes/
│   │   │   │   ├── public.js
│   │   │   │   ├── me.js
│   │   │   │   └── admin.js
│   │   │   ├── utils/
│   │   │   └── server.js
│   │   │
│   │   ├── package.json
│   │   └── .env.example
│   │
│   └── supabase/
│
└── README.md
```

## 🔌 API Documentation

**Base URL:**

```text
https://fitzone-api-j3yp.onrender.com
```

### 1. Health Check

| Property | Value |
|---|---|
| Method | GET |
| Endpoint | `/api/health` |
| Purpose | Check backend availability |

Example response:

```json
{
  "ok": true
}
```

### 2. Nutrition Plans

| Property | Value |
|---|---|
| Method | GET |
| Endpoint | `/api/nutrition` |
| Purpose | Retrieve nutrition plans |

Example response structure:

```json
{
  "tier": 1,
  "items": []
}
```

### 3. Contact

| Property | Value |
|---|---|
| Method | POST |
| Endpoint | `/api/contact` |
| Purpose | Submit contact messages |

The endpoint validates submitted information and stores contact messages through Supabase.

## ⚙️ Installation and Setup

### Prerequisites

- Node.js and npm
- Git
- Code editor (VS Code recommended)
- Supabase account

### Step 1: Clone the Repository

```bash
git clone https://github.com/pratheekmerigala-eng/Fitzone.git
```

### Step 2: Navigate to the Project

```bash
cd Fitzone/fitzone
```

### Step 3: Configure the Backend

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference and configure the required Supabase credentials and application settings.

**Never upload your actual `.env` file or secret keys to GitHub.**

### Step 4: Start the Backend

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:4000
```

### Step 5: Start the Frontend

Open another terminal and navigate to the frontend directory.

```bash
cd frontend
npm install
```

Run the frontend using the development command specified in its `package.json`.

## 🧪 API Testing

API testing can be performed using Postman.

| Test | Method | Endpoint |
|---|---|---|
| Health Check | GET | `/api/health` |
| Nutrition Plans | GET | `/api/nutrition` |
| Contact Submission | POST | `/api/contact` |

Example health-check request:

```text
GET https://fitzone-api-j3yp.onrender.com/api/health
```

Expected response:

```json
{
  "ok": true
}
```

## ☁️ Deployment

FitZone is deployed using Render.

- Frontend: https://fitzone-74eo.onrender.com
- Backend: https://fitzone-api-j3yp.onrender.com

Supabase is integrated for database services.

## 🚀 Future Enhancements

- Personalized workout recommendations.
- Fitness progress tracking.
- Advanced nutrition planning.
- User activity analytics.
- Improved fitness dashboards.
- Additional fitness-related API integrations.

## 🎯 Project Objective

The main objective of FitZone is to provide a convenient digital platform for accessing fitness and nutrition resources through a user-friendly web application.

## 👨‍💻 Author

**Pratheek Merigala**

GitHub: https://github.com/pratheekmerigala-eng

---

<p align="center">
  <strong>FitZone – Build Better Habits. Stay Fit. Live Healthy. 💪</strong>
</p>
