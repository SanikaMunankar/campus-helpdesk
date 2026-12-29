import frappe

TYPES = ["Login and Access", "Email", "Campus Wi-Fi", "Software Installation"]

SAMPLES = [
    ("Portal password rejected", "Login and Access", "asha@example.com"),
    ("Mailbox not syncing", "Email", "ravi@example.com"),
    ("Wi-Fi drops in library", "Campus Wi-Fi", "meera@example.com"),
    ("Need MATLAB installed", "Software Installation", "john@example.com"),
]


def run():
    if not frappe.db.exists("HD Ticket Status", {"label_agent": "In Progress"}):
        frappe.get_doc({
            "doctype": "HD Ticket Status",
            "label_agent": "In Progress",
            "category": "Open",
        }).insert(set_name="In Progress")

    for name in TYPES:
        if not frappe.db.exists("HD Ticket Type", name):
            frappe.get_doc({"doctype": "HD Ticket Type"}).insert(set_name=name)

    for subject, ticket_type, email in SAMPLES:
        if not frappe.db.exists("HD Ticket", {"subject": subject}):
            frappe.get_doc({
                "doctype": "HD Ticket",
                "subject": subject,
                "description": "Fictional sample ticket.",
                "ticket_type": ticket_type,
                "raised_by": email,
                "status": "Open",
            }).insert()

        email = "api@campus.example"
    if not frappe.db.exists("User", email):
        user = frappe.get_doc({
            "doctype": "User",
            "email": email,
            "first_name": "Campus API",
            "send_welcome_email": 0,
        }).insert()
        user.add_roles("Agent")
    if not frappe.db.exists("HD Agent", {"user": email}):
        frappe.get_doc({
            "doctype": "HD Agent",
            "user": email,
            "agent_name": "Campus API",
        }).insert()

    frappe.db.commit()
    print("SEED DONE")