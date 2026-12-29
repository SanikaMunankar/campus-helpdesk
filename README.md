# Campus Helpdesk

A small app where students and staff report software problems, and the support team tracks them until they are fixed.

## How it works

- **React** is the screen you see in the browser.
- **Python** checks what you typed and applies the rules.
- **Frappe Helpdesk** saves the tickets and their history.

```
Browser (React, port 5173)
        ↓
Python API (port 5000)     checks input and rules
        ↓
Frappe Helpdesk (port 8000) saves tickets and history
```

The screen talks only to Python. Python talks to Frappe.

A ticket moves one way: **Open → In Progress → Resolved**. A note is needed to resolve it.

## Versions used

| Tool | Version | Commit ID |
|---|---|---|
| Frappe | 16.68.0 | `1e59ebb8121933131de8bea83d58e8e6c80ac43b` |
| Helpdesk | 16.4.0 | `251c77ee432d943c5bba371a517c7b3c858e8346` |
| Telephony | 0.0.1 | `ce3eed5283b4145c4d9fd9e79f3fc24aff0a5896` |
| Node | 26.15.1 | |
| Python | 3.14 | |

Made on Windows 10 using Ubuntu (WSL2) and Docker Desktop.

## Before you start

Install Docker, Python (with `venv`) and Node.js.

## Step 1: Start Frappe Helpdesk

```bash
cd frappe
docker compose up -d
docker compose logs -f frappe
```

The first time takes a while. Wait until you see `Running on http://...:8000`, then press `Ctrl+C`.

Open http://helpdesk.localhost:8000/helpdesk
Username: `Administrator`, password: `admin` (only for your own computer).

Sample tickets are added automatically.

## Step 2: Get the secret keys

Python needs keys to talk to Frappe.

1. Open http://helpdesk.localhost:8000/app/user/api@campus.example
2. Find **API Access** and click **Generate Keys**.
3. Copy the API Secret, then the API Key.
4. Make your own settings file:

```bash
cd ../backend
cp .env.example .env
```

5. Open `.env` and put your two keys in it. Never share this file.

## Step 3: Start Python

In the `backend` folder:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 5000
```

Leave this window open.

## Step 4: Start React

In a new window, from the main project folder:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173

## Stop and start again

In the `frappe` folder, use `docker compose stop` to stop and `docker compose start` to start. Do not use `docker compose down`, as it removes the installation.

## Test checklist

1. Create a ticket and find it using the filters.
2. Click **Resolve** while it is Open. It is rejected.
3. Click **Start progress**.
4. Click **Resolve** with a blank note. It is rejected.
5. Add a note and click **Resolve**.
6. Refresh and reopen the ticket. The history shows both changes.

## Why status and history always match

Changing the status and writing the history happen together, in one step inside Frappe. If either one fails, **both are cancelled**.

We tested this by causing an error on purpose halfway through. The ticket stayed **Open** and no history was added.

Changes made directly inside Helpdesk, and not through this app, are not added to this history.

## Project structure

```
campus-helpdesk/
├── README.md
├── AI_USAGE.md
├── backend/
│   ├── main.py              Python API: checks and rules
│   ├── requirements.txt     Python packages
│   └── .env.example         Sample settings (no real keys)
├── frontend/
│   ├── src/
│   │   ├── App.jsx          The screen
│   │   ├── main.jsx         Starts React
│   │   └── style.css        Styling
│   ├── vite.config.js       Sends /api requests to Python
│   └── package.json         JavaScript packages
└── frappe/
    ├── docker-compose.yml   The three containers
    ├── init.sh              Installs Frappe automatically
    ├── versions.txt         Versions used
    └── campus_ext/          Our Frappe add-on
        └── campus_ext/
            ├── api.py       Saves status and history together
            ├── seed.py      Adds categories and sample tickets
            └── campus_ext/doctype/campus_status_history/
                             The history table
```
