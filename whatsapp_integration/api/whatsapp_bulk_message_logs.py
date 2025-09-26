import json
import re

# from frappe.utils import now, getdate
import frappe
import requests
from datetime import datetime, timedelta


@frappe.whitelist(allow_guest=True)
def get_whatsapp_message_id_bulk(response):
    # Remove microseconds from the datetime string forme time and date
    datetime_str = response["created"]
    datetime_str_without_microseconds = datetime_str.split(".")
    date_time_split = datetime_str_without_microseconds[0].split("T")
    add_time = date_time_split[1]
    # Convert time string to datetime object
    time_obj = datetime.strptime(add_time, "%H:%M:%S")

    # Add 5 hours and 30 minutes
    new_time_obj = time_obj + timedelta(hours=5, minutes=30)

    # Format the new time as a string
    new_time_str = new_time_obj.strftime("%H:%M:%S")

    date_time = date_time_split[0] + " " + new_time_str

    # Get the all Whatsapp message logs
    logs_time = frappe.db.sql(
        "select name,sent_date from `tabWhatsApp Bulk Message Log Item`", as_dict=True
    )

    # get the log name with date time filter and update message id
    for i in logs_time:
        send_date_first = str(i.sent_date).split(".")
        send_date = re.split(r"[.\s]", str(i.sent_date))
        time_obj_s = datetime.strptime(send_date[1], "%H:%M:%S")
        new_time_obj_s = time_obj_s + timedelta(seconds=6)
        time_string = new_time_obj_s.strftime("%H:%M:%S")
        log_date_time = send_date[0] + " " + time_string

        if send_date_first[0] <= date_time and log_date_time >= date_time:
            frappe.db.set_value(
                "WhatsApp Bulk Message Log Item",
                i.name,
                "whatsapp_message_id",
                response["whatsappMessageId"],
            )
            break


# Crate a WhatsApp Bulk Message Logs
@frappe.whitelist()
# def create_bulk_message_log(number, doctype, docname, sent_date, template, message):
def create_bulk_message_log(log_data, doctype):                     
    # crate a records for bulk message log
    whatsapp_log = frappe.new_doc("WhatsApp Bulk Message Log")
    whatsapp_log.doctype_name = doctype

    # APPEND MESSAGE LOGS INTO CHILD TABLE
    for item in log_data:
        lead_data = frappe.db.sql(
            " select lead_name from `tabLead` where name=%s ",
            (item["docname"]),
            as_dict=True,
        )
        whatsapp_log.append(
            "items",
            {
                "lead_name": lead_data[0].lead_name,
                "lead_contact": item["number"],
                "sent_date": item["sent_date"],
                "template": item["template"],
                "message": item["message"],
                "sent_by": frappe.session.user,
                "docname": item["docname"],
            },
        )
    whatsapp_log.insert()
    frappe.db.commit()
    whatsapp_log.reload()  
           