import frappe

# Import Function from athor file
from .create_whatsapp_message_log import get_whatsapp_message_id
from .whatsapp_bulk_message_logs import get_whatsapp_message_id_bulk

# Get the Sent Message Id Using Webhooks
@frappe.whitelist(allow_guest=True)
def get_whatsapp_message_id_webhooks():    
    frappe.call(get_whatsapp_message_id, frappe.form_dict)
    frappe.call(get_whatsapp_message_id_bulk, frappe.form_dict)

# Get The Rsponse Of Webhooks and check status and update in whatsapp message logs
def message_status_check(response):        
    log_message_id = frappe.db.sql("select name, whatsapp_message_id from `tabWhatsApp Message Log Table`", as_dict=True)
    log_message_id_bulk = frappe.db.sql("select name, whatsapp_message_id from `tabWhatsApp Bulk Message Log Item`", as_dict=True)

    for id in log_message_id:
        if id.whatsapp_message_id == response['whatsappMessageId'] and response['statusString'] == 'Delivered':
            frappe.db.set_value("WhatsApp Message Log Table", id.name, 'message_delivered', 1)
            break
        elif id.whatsapp_message_id == response['whatsappMessageId'] and response['statusString'] == 'Read':
            frappe.db.set_value("WhatsApp Message Log Table", id.name, 'message_read', 1)
            break
        elif id.whatsapp_message_id == response['whatsappMessageId'] and response['statusString'] == 'Replied':
            frappe.db.set_value("WhatsApp Message Log Table", id.name, 'message_replied', 1)
            break

    for id in log_message_id_bulk:
        if id.whatsapp_message_id == response['whatsappMessageId'] and response['statusString'] == 'Delivered':
            frappe.db.set_value("WhatsApp Bulk Message Log Item", id.name, 'message_delivered', 1)
            break
        elif id.whatsapp_message_id == response['whatsappMessageId'] and response['statusString'] == 'Read':
            frappe.db.set_value("WhatsApp Bulk Message Log Item", id.name, 'message_read', 1)
            break
        elif id.whatsapp_message_id == response['whatsappMessageId'] and response['statusString'] == 'Replied':
            frappe.db.set_value("WhatsApp Bulk Message Log Item", id.name, 'message_replied', 1)
            break


@frappe.whitelist(allow_guest=True)
def sent_message_status_check():    
    frappe.call(message_status_check, frappe.form_dict)   