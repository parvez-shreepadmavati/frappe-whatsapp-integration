import datetime
import json
import re
# from frappe.utils import now, getdate
import frappe
import requests
from datetime import datetime, timedelta

@frappe.whitelist(allow_guest=True)
def get_whatsapp_message_id(response):
    # Remove microseconds from the datetime string forme time and date
    datetime_str = response['created']
    datetime_str_without_microseconds = datetime_str.split('.')
    date_time_split = datetime_str_without_microseconds[0].split('T')
    add_time = date_time_split[1]
    # Convert time string to datetime object
    time_obj = datetime.strptime(add_time, "%H:%M:%S")

    # Add 5 hours and 30 minutes
    new_time_obj = time_obj + timedelta(hours=5, minutes=30)   

    # Format the new time as a string
    new_time_str = new_time_obj.strftime("%H:%M:%S")
    
    date_time = date_time_split[0] +" "+ new_time_str   

    # Get the all Whatsapp message logs
    logs_time =  frappe.db.sql("select name,sent_date from `tabWhatsApp Message Log Table`", as_dict=True)

    # get the log name with date time filter and update message id
    for i in logs_time:
        send_date_first = str(i.sent_date).split('.')
        send_date = re.split(r'[.\s]', str(i.sent_date))        
        time_obj_s = datetime.strptime(send_date[1], "%H:%M:%S")        
        new_time_obj_s = time_obj_s + timedelta(seconds=10)
        time_string = new_time_obj_s.strftime("%H:%M:%S")
        log_date_time = send_date[0] + " " + time_string         

        if send_date_first[0] <= date_time and log_date_time >= date_time:            
            frappe.db.set_value("WhatsApp Message Log Table", i.name, 'whatsapp__message_id', response['whatsappMessageId'])            
            break     

'''
Previously used code for creating whatsapp message log
'''
# # WHATSAPP MESSAGE LOG FUNCTION
# @frappe.whitelist()
# def create_whatsapp_message_log(number, doctype, docname, sent_date, template, message):
#     # CHECK FOR THE DUPLICATE DOCUMENT ENTRIES
#     duplicate_doc = frappe.db.get_list(
#         "WhatsApp Message Log",
#         filters={"whatsapp_no": number, "doc_type": doctype},
#         fields=["name"],
#     )

#     # IF NO DUPLICATE DOC IT WILL CREATE A NEW ENTRY
#     if duplicate_doc == []:
#         # CREATE A NEW DOC
#         whatsapp_log = frappe.new_doc("WhatsApp Message Log")
#         whatsapp_log.whatsapp_no = number
#         whatsapp_log.doc_type = doctype
#         whatsapp_log.docname = docname

#         # APPEND MESSAGE LOGS INTO CHILD TABLE
#         whatsapp_log.append(
#             "messages_log",
#             {
#                 "sent_date": sent_date,
#                 "template": template,
#                 "message": message,
#                 "sent_by": frappe.session.user,
#             },
#         )
#         whatsapp_log.insert()
#         frappe.db.commit()
#         whatsapp_log.reload()

#     # IF THE DOC IS ALREADY EXIST IT WILL APPEND THE MESSAGE LOG INTO THE CHILD TABLE
#     else:
#         # GET THE EXISTING DOC OF WHATSAPP MESSAGE LOG
#         whatsapp_log = frappe.get_doc("WhatsApp Message Log", duplicate_doc[0].name)

#         # APPEND MESSAGE LOGS INTO CHILD TABLE
#         whatsapp_log.append(
#             "messages_log",
#             {
#                 "sent_date": sent_date,
#                 "template": template,
#                 "message": message,
#                 "sent_by": frappe.session.user,
#             },
#         )
#         whatsapp_log.save()
#         frappe.db.commit()
#         whatsapp_log.reload()

'''
WHATSAPP MESSAGE LOG FUNCTION 
with dynamic comment addition
'''
import frappe, json

# HELPER: Map dynamic fields for WATI
def map_dynamic_filelds_for_wati(l_mobile, doctype="", data=""):
    data1 = json.loads(data)
    final_list = []
    dynamic, static = [], []

    for i in data1:
        if i.get("is_dynamic") == 1:
            dynamic.append(i)
        else:
            static.append(i)

    value_v = [d["value"] for d in dynamic]
    value_n = [d["name"] for d in dynamic]

    final_values = []
    for i in value_v:
        if i == "value":
            return "Terminate"

        if doctype == "Opportunity":
            final_values.append(
                frappe.db.get_value(doctype, {"whatsapp": l_mobile}, i)
            )
        elif doctype == "Equipment":
            final_values.append(
                frappe.db.get_value("Item", {"whatsapp_no": l_mobile}, i)
            )
        else:
            final_values.append(
                frappe.db.get_value(doctype, {"whatsapp_no": l_mobile}, i)
            )

    for idx, val in enumerate(final_values):
        final_list.append({"name": value_n[idx], "value": val})

    for s in static:
        final_list.append({"name": s["name"], "value": s["value"]})

    return final_list


# HELPER: Add comment dynamically
def add_whatsapp_comment(doctype, docname, template, message, bt=None):
    """Adds a formatted WhatsApp comment into any doctype dynamically"""
    
    if message:
        content = f"""
            <div class='card'>
                <b style='color: green' class='px-2 pt-2'>
                    <i class='fa fa-whatsapp' aria-hidden='true'></i> Whatsapp Message Sent:
                </b>
                <span class='px-2 pb-2'>{message}</span>
            </div>
        """
    # else:
    #     # Fetch template sample
    #     sample = frappe.db.get_value(
    #         "WhatsApp Templates", {"template_name": template}, "sample"
    #     )
    #     if not sample:
    #         return

    #     sample = sample.replace("{{", "{").replace("}}", "}")

    #     keysList = [x["name"] for x in bt]
    #     valuesList = [x["value"] for x in bt]
    #     res = dict(zip(keysList, valuesList))

    #     formatted = sample.format(**res)
    #     content = f"""
    #         <div class='card'>
    #             <b style='color: green' class='px-2 pt-2'>
    #                 <i class='fa fa-whatsapp' aria-hidden='true'></i> Whatsapp Template Sent:
    #             </b>
    #             <a href='/app/templates/{template}' class='px-2 pb-2'>{formatted}</a>
    #         </div>
    #     """

    # Insert comment dynamically
    frappe.get_doc({
        "doctype": "Comment",
        "comment_type": "Comment",
        "reference_doctype": doctype,
        "reference_name": docname,
        "content": content,
        "comment_by": frappe.session.user,
    }).insert(ignore_permissions=True)


# MAIN: WhatsApp Message Log + Comment
@frappe.whitelist()
def create_whatsapp_message_log(number, doctype, docname, sent_date, template, message, bt1=None):
    """
    - Logs WhatsApp messages in 'WhatsApp Message Log'
    - Adds comments dynamically in the target doctype (Lead, Customer, etc.)
    - Supports both static messages and template-based messages
    """

    # 1️⃣ Handle template data (dynamic/static fields)
    bt = []
    if bt1:
        bt = map_dynamic_filelds_for_wati(number, doctype, bt1)

    # 2️⃣ Check for duplicate log
    duplicate_doc = frappe.db.get_list(
        "WhatsApp Message Log",
        filters={"whatsapp_no": number, "doc_type": doctype, "docname": docname},
        fields=["name"],
    )

    if not duplicate_doc:
        whatsapp_log = frappe.new_doc("WhatsApp Message Log")
        whatsapp_log.whatsapp_no = number
        whatsapp_log.doc_type = doctype
        whatsapp_log.docname = docname
    else:
        whatsapp_log = frappe.get_doc("WhatsApp Message Log", duplicate_doc[0].name)

    # 3️⃣ Append message log entry
    whatsapp_log.append(
        "messages_log",
        {
            "sent_date": sent_date,
            "template": template,
            "message": message,
            "sent_by": frappe.session.user,
        },
    )
    whatsapp_log.save(ignore_permissions=True)
    frappe.db.commit()

    # 4️⃣ Add comment dynamically
    add_whatsapp_comment(doctype, docname, template, message, bt)

    return "okey"
