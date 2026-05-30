# Walkthrough: API Configuration and Testing Environments Switching

We updated the environment configuration to allow direct, simple switching between local development and staging environments.

---

## 🛠️ Environment Configuration Setup

Your root [.env](file:///c:/Users/cortex/Desktop/TTL_Support_Tool/.env) uses only the `VITE_API_URL` variable:

```env
# --- VITE API URL Configuration ---
# Choose only ONE active VITE_API_URL line. Comment out the other.

# Option 1: Remote Staging Backend (For testing staging domain, or when building)
VITE_API_URL=http://ticket.tutelartechlabs.com

# Option 2: Local Backend (For testing local backend changes on port 5000)
# VITE_API_URL=http://localhost:5000
```

---

## 🚀 How to Use the Switching Configuration

### Option 1: Remote Staging Backend
Use this when you want to test against the staging database or build the frontend for staging.

1. Configure [.env](file:///c:/Users/cortex/Desktop/TTL_Support_Tool/.env) as:
   ```env
   VITE_API_URL=http://ticket.tutelartechlabs.com
   # # VITE_API_URL=http://localhost:5000
   ```
2. Start the frontend:
   ```powershell
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser. All code edits you make will hot-reload instantly and send database/login requests directly to staging (`http://ticket.tutelartechlabs.com`).
   *(Note: This option may trigger browser CORS issues during development if the remote server's headers block requests originating from localhost:5173).*

---

### Option 2: Local Backend
Use this when you are running both frontend and backend locally and want to test changes to both.

1. Configure [.env](file:///c:/Users/cortex/Desktop/TTL_Support_Tool/.env) as:
   ```env
   # VITE_API_URL=http://ticket.tutelartechlabs.com
   VITE_API_URL=http://localhost:5000
   ```
2. Run both the frontend and backend servers.
3. Open `http://localhost:5173` in your browser. Since the local Express backend has CORS fully enabled, all requests will go through without any browser blocks.
