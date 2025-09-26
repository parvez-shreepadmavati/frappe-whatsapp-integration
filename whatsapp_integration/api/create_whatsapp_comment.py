import datetime
import json
import re
# from frappe.utils import now, getdate
import frappe
import requests
from datetime import datetime, timedelta


# Create A Comment For Update Activities
@frappe.whitelist()
def set_comment(reference_doctype, reference_name, comment_type, template, message):    
    owner = frappe.session.user
    sample = frappe.db.get_value("WhatsApp Templates", filters={'template_name': template}, fieldname=["message"])
    
    formatted_text = sample  
    # Format The Data In Massge Formate For Store in Comment  
    for item in message:        
        formatted_text = formatted_text.replace('{{' + item['name'] + '}}', item['value'])

        content = f"<div class='card'><b style='color: green' class='px-2 pt-2'>Whatsapp Message Sent: </b> <span class='px-2 pb-2'>{formatted_text}</span></div>"

    # Crate A Comment For A Whatsapp Message Sent
    activity = frappe.get_doc(
        {"doctype": "Comment",
         "comment_type": comment_type,
         "reference_doctype": reference_doctype,
         "reference_name": reference_name,
         "content": content})
    activity.insert()
    frappe.db.commit()

    comment = frappe.get_last_doc('Comment')
    frappe.db.set_value('Comment', f'{comment.name}', {"owner": owner})
    frappe.db.commit()
