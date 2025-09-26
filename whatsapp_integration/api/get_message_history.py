import datetime
import json
import re
from frappe.utils import now, getdate
import frappe
import requests


# GET THE MESSAGE LOGS AND SEND THEM TO THE WHATSAPP SCREEN
@frappe.whitelist()
def get_message_history(number, doctype, docname):
    message_log_list = frappe.db.get_list(
        "WhatsApp Message Log",
        filters={"whatsapp_no": number, "doc_type": doctype, "docname": docname},
        fields=["name"],
    )
    if message_log_list != []:
        message_log_history = frappe.get_doc(
            "WhatsApp Message Log", message_log_list[0].name
        )
        message_history = message_log_history.messages_log
        return message_history
    else:
        return False
