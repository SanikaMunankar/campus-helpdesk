# AI Usage

I used Claude to help me find and fix errors. I ran the commands and tests on my laptop.

## 1. Fixing the Ticket History Error

**Task type:** Programming

**Problem:** Opening a ticket's history returned a 502 error. Frappe reported `Unknown column 'from_status'`.

**Representative prompt:** "History is failing with this error. Here are my table fields."

**What I used:** The AI found that the table fields were named `from_ticket` and `to_ticket`, but the code expected `from_status` and `to_status`. I renamed the fields.

**What did not work:** Earlier guesses about a missing file or wrong spacing did not fix it. Reading Frappe's real error did.

**What I changed after testing:** A blank note was rejected, but I could not see the message. It now shows at the bottom of the screen for 4 seconds.

**How I checked:** History loaded. I caused an error on purpose while saving: the ticket stayed Open and no history was saved.

**Code:** `frappe/campus_ext/campus_ext/api.py`, `frontend/src/App.jsx`, and the `Campus Status History` table

## 2. Fixing the Frappe API Access Error

**Task type:** Setup and configuration

**Problem:** Testing access to Frappe returned `PermissionError`, and later `AuthenticationError`.

**Representative prompt:** "My API request is rejected with these errors. What is wrong with my setup?"

**What I used:** The `Authorization` header was not in the correct format. It needs the word `token`, then the key and secret. I corrected it and tested again.

**What did not work:** The AI first said the user was missing a permission. The real cause of that error was the header.

**How I checked:** The request returned my four ticket categories. Python uses a separate agent account, and the keys stay in `.env`, which is not in Git.

**Files:** `backend/main.py`, `backend/.env.example`
