import html
import json
import os
import re
from typing import Annotated, Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr, StringConstraints

load_dotenv()

frappe = httpx.Client(
    base_url=os.environ["FRAPPE_URL"],
    headers={
        "Host": os.environ["FRAPPE_SITE"],
        "Authorization": f"token {os.environ['FRAPPE_API_KEY']}:{os.environ['FRAPPE_API_SECRET']}",
    },
    timeout=10,
)

Category = Literal["Login and Access", "Email", "Campus Wi-Fi", "Software Installation"]
Status = Literal["Open", "In Progress", "Resolved"]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=140)]
FIELDS = ["name", "subject", "ticket_type", "status", "raised_by", "creation"]
NEXT = {"Open": "In Progress", "In Progress": "Resolved"}

app = FastAPI()


class NewTicket(BaseModel):
    title: Title
    description: Text
    category: Category
    requester_email: EmailStr


class StatusChange(BaseModel):
    status: Status
    note: str = ""


def send(method, url, **kwargs):
    try:
        response = frappe.request(method, url, **kwargs)
        response.raise_for_status()
    except httpx.HTTPStatusError as error:
        if error.response.status_code == 404:
            raise HTTPException(404, "Ticket not found")
        print("FRAPPE ERROR:", error.response.status_code, error.response.text[-1500:])
        raise HTTPException(502, "Helpdesk request failed")
    except httpx.HTTPError as error:
        print("FRAPPE ERROR:", error)
        raise HTTPException(502, "Could not reach Helpdesk. Refresh before retrying.")
    return response.json()


def public(row):
    return {
        "id": str(row["name"]),
        "title": row["subject"],
        "category": row["ticket_type"],
        "status": row["status"],
        "requester_email": row["raised_by"],
        "created_at": row["creation"],
    }


@app.get("/categories")
def categories():
    return list(Category.__args__)


@app.post("/tickets", status_code=201)
def create_ticket(ticket: NewTicket):
    row = send("POST", "/api/resource/HD Ticket", json={
        "subject": ticket.title,
        "description": html.escape(ticket.description),
        "ticket_type": ticket.category,
        "raised_by": ticket.requester_email,
        "status": "Open",
    })["data"]
    return public(row)


@app.get("/tickets")
def list_tickets(status: Status | None = None, category: Category | None = None):
    filters = []
    if status:
        filters.append(["status", "=", status])
    if category:
        filters.append(["ticket_type", "=", category])
    rows = send("GET", "/api/resource/HD Ticket", params={
        "fields": json.dumps(FIELDS),
        "filters": json.dumps(filters),
        "order_by": "creation desc",
        "limit_page_length": 100,
    })["data"]
    return [public(row) for row in rows]


@app.get("/tickets/{ticket_id}")
def get_ticket(ticket_id: str):
    if not ticket_id.isdigit():
        raise HTTPException(422, "Invalid ticket ID")
    row = send("GET", f"/api/resource/HD Ticket/{ticket_id}")["data"]
    description = re.sub(r"<[^>]+>", "", row.get("description") or "")
    return {**public(row), "description": html.unescape(description)}


@app.post("/tickets/{ticket_id}/status")
def change_status(ticket_id: str, change: StatusChange):
    current = get_ticket(ticket_id)["status"]
    note = change.note.strip()
    if NEXT.get(current) != change.status:
        raise HTTPException(409, f"Cannot change {current} to {change.status}")
    if change.status == "Resolved" and not note:
        raise HTTPException(422, "Resolution note is required")
    return send("POST", "/api/method/campus_ext.api.change_status",
                json={"ticket": ticket_id, "status": change.status, "note": note})["message"]


@app.get("/tickets/{ticket_id}/history")
def ticket_history(ticket_id: str):
    get_ticket(ticket_id)
    return send("GET", "/api/method/campus_ext.api.history",
                params={"ticket": ticket_id})["message"]