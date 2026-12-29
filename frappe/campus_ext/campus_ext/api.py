import frappe

NEXT = {"Open": "In Progress", "In Progress": "Resolved"}


@frappe.whitelist(methods=["POST"])
def change_status(ticket, status, note=""):
    doc = frappe.get_doc("HD Ticket", ticket, for_update=True)
    doc.check_permission("write")
    old = doc.status
    note = (note or "").strip()

    if NEXT.get(old) != status:
        frappe.throw(f"Cannot change {old} to {status}")
    if status == "Resolved" and not note:
        frappe.throw("Resolution note is required")

    doc.status = status
    doc.save()
    frappe.get_doc({
        "doctype": "Campus Status History",
        "ticket": doc.name,
        "from_status": old,
        "to_status": status,
        "note": note,
    }).insert(ignore_permissions=True)
    return {"id": doc.name, "status": status}


@frappe.whitelist(methods=["GET"])
def history(ticket):
    frappe.get_doc("HD Ticket", ticket).check_permission("read")
    return frappe.get_all(
        "Campus Status History",
        filters={"ticket": ticket},
        fields=["from_status", "to_status", "note", "creation"],
        order_by="creation asc",
    )