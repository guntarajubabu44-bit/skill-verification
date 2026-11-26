# AAROGYA DRISHTI — Local Installation & Setup Guide
**Platform:** Node.js 22 LTS / Express 4 / MongoDB 7.0+  
**Target:** AAROHAN Inter-Centre Hackathon 2026 Evaluation

> **MANDATORY CLINICAL & DEMO NOTICE:**  
> **NOT FOR CLINICAL USE.** This platform is an investigational decision-support prototype. All seeded cases and pathology summaries are **synthetic demo artifacts**.

---

## 1. System Prerequisites

Ensure your environment satisfies the following minimum prerequisites:
- **Node.js**: v20.x or v22.x LTS (Tested and verified on Node v24.21.0)
- **Package Manager**: npm v10.x+
- **Database**: MongoDB v6.0+ or v7.0+ (Local Community Server, Docker container, or MongoDB Atlas cluster)
- **Operating System**: Linux (Ubuntu 22.04+), macOS, or Windows 10/11 (PowerShell / WSL2)
- **Build Tools**: Standard C++ build tools (for native compilation of `sharp` and `bcryptjs`):
  - Ubuntu/Debian: `sudo apt-get install -y build-essential libvips-dev python3`
  - macOS: `xcode-select --install`
  - Windows: Visual Studio Build Tools / `windows-build-tools`

---

## 2. Step-by-Step Installation

### Step 1: Clone the Repository
```bash
git clone https://github.com/aarogya-drishti/aarogya-drishti-backend.git
cd aarogya-drishti-backend
```

### Step 2: Install Node.js Dependencies
```bash
npm install
```

### Step 3: Configure Environment Variables
Copy the template configuration file:
```bash
cp .env.example .env
```
Inspect and adjust `.env` parameters if required:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/aarogya_drishti_dev
JWT_ACCESS_SECRET=aarogya-dev-access-secret-32-chars-min!
JWT_REFRESH_SECRET=aarogya-dev-refresh-secret-32-chars-min!
FIELD_ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
CORS_ORIGIN=http://localhost:3000,http://localhost:5173
UPLOAD_DIR=./private-uploads
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=1000
LIVEKIT_API_KEY=devkey
LIVEKIT_API_SECRET=secret0123456789abcdef0123456789abcdef
```

---

## 3. Database Seeding & Verification

Populate the database with the full ITDA Paderu synthetic clinical dataset (including evaluator accounts, Korra Devudu 46yo patient, biopsy order, and treatment linkage):
```bash
npm run seed
```
*Expected Terminal Output:*
```
{"timestamp":"...","level":"INFO","message":"=== Starting AAROGYA DRISHTI ITDA Paderu Synthetic Seed ==="}
...
{"timestamp":"...","level":"INFO","message":"=== ITDA Paderu Synthetic Seed Completed Successfully! ==="}
```

---

## 4. Running the Automated Test Suite

Execute the comprehensive test suite (14 test suites, 117 automated unit, resilience, and E2E workflow tests):
```bash
npm test
```
*Expected Result:*
```
Test Suites: 14 passed, 14 total
Tests:       117 passed, 117 total
Snapshots:   0 total
Time:        48.54 s
Ran all test suites.
```

---

## 5. Starting the Application Server

### Development Mode (with hot-reload):
```bash
npm run dev
```

### Production Mode:
```bash
npm start
```

### Access Interactive Swagger Documentation:
Open your browser and navigate to:  
👉 **`http://localhost:5000/api/v1/docs`**

### Check Health & Operational Statistics:
- Healthcheck: `http://localhost:5000/api/v1/health`
- Public Dynamic Stats: `http://localhost:5000/api/v1/public/stats`
