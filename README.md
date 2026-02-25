# KNUST Online Exam Platform

A full-stack coding exam platform similar to LeetCode/HackerRank, built for university use.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Code Editor | @monaco-editor/react |
| Backend | Java 17 + Spring Boot 3 |
| Auth | Spring Security + JWT |
| Database | MySQL 8 |
| ORM | Spring Data JPA + Hibernate |
| Code Execution | Judge0 API |

## Prerequisites

- Java 17+
- Maven 3.8+
- Node.js 18+
- MySQL 8 running on localhost:3306

## Setup

### 1. Database

Create the MySQL database (or let Spring Boot auto-create it):

```sql
CREATE DATABASE exam_platform;
```

### 2. Backend Configuration

Edit `backend/src/main/resources/application.properties`:

```properties
spring.datasource.username=root
spring.datasource.password=your_password   # <-- change this

judge0.api.key=YOUR_RAPIDAPI_KEY           # <-- get from RapidAPI
```

**Getting a Judge0 API Key:**
1. Go to https://rapidapi.com/judge0-official/api/judge0-ce
2. Sign up / log in
3. Subscribe to the free tier
4. Copy your `X-RapidAPI-Key`

### 3. Run Backend

```bash
cd backend
mvn spring-boot:run
```

The server starts on http://localhost:8080

### 4. Run Frontend

```bash
cd frontend
npm install   # first time only
npm run dev
```

The app opens at http://localhost:5173

## Default Admin Credentials

```
Email:    admin@knust.edu.gh
Password: admin123
```

A sample exam "CS 101 - Introduction to Programming" with 2 questions is auto-seeded on first run.

## How to Create an Exam

1. Log in as admin (`admin@knust.edu.gh` / `admin123`)
2. Navigate to **Exams** → **Create Exam**
3. Fill in title, description, start/end times, and duration
4. Click **Save** — you'll be redirected to the Question Editor
5. Add questions with test cases (mark grading-only test cases as Hidden)
6. Go back to Exams, click **Publish** to make it visible to students

## How to Enroll Students

**Option 1: CSV Bulk Import**
1. Go to **Students** → **Import CSV**
2. Upload a CSV with header: `full_name,student_id,email,password`

**Option 2: Manual Registration**
- Students register at `/register`
- Or admin adds them via **Students** → **Add Student**

**Option 3: Auto-enroll**
- Students can self-enroll by clicking **Enroll** on the dashboard

## Anti-Cheat Features

- Mandatory fullscreen during exam
- Tab/window switching detection (3 strikes = auto-submit)
- Right-click and developer tools shortcuts blocked
- All violations logged to the database with timestamps
- Admin can view violations in Exam Results

## API Base URL

- Backend: `http://localhost:8080/api`
- Frontend env: `frontend/.env` → `VITE_API_BASE_URL`

## Project Structure

```
exam-platform/
├── backend/          # Spring Boot 3 application
│   └── src/main/java/com/knust/examplatform/
│       ├── config/       # Security, CORS, DataInitializer
│       ├── controller/   # REST controllers
│       ├── service/      # Business logic + JudgeService
│       ├── repository/   # JPA repositories
│       ├── model/        # JPA entities
│       ├── dto/          # Request/Response DTOs
│       ├── security/     # JWT filter & token provider
│       └── exception/    # Global error handler
└── frontend/         # React + Vite app
    └── src/
        ├── api/          # Axios + API calls
        ├── components/   # Navbar, ProtectedRoute, ViolationOverlay
        ├── context/      # AuthContext
        ├── hooks/        # useExamTimer, useAntiCheat
        └── pages/
            ├── auth/     # Login, Register
            ├── student/  # Dashboard, ExamRoom, Results
            └── admin/    # Dashboard, ExamManager, QuestionEditor, etc.
```
