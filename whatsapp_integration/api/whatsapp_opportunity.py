import datetime
import json
import re
# from frappe.utils import now, getdate
import frappe
import requests
from datetime import datetime, timedelta

# IMPORT THE CREATE WHATSAPP ACTIVITIES FUNCTION
from .create_whatsapp_comment import set_comment


def get_the_template():    
    # Get all templates with name 'opportunity_alert_to_sales_person'
    message = str(frappe.db.sql(" select message from `tabWhatsApp Templates` where name=%s ", ('opportunity_alert_to_sales_person'), as_dict=True))
      
    # SETTING THE PATTERN TO GET THE FIELD OF THE TEMPLATE MESSAGE
    pattern = r"{{(.*?)}}"

    # MAKE THE LIST OF THE FIELD
    matches = re.findall(pattern, message)
    return matches , message 

@frappe.whitelist(allow_guest=True)
def whatsapp_message_send_opportunity(doc, method):    
    if doc.reference_type == "Opportunity" and doc.status == "Open":        
        user_details = frappe.db.sql("select mobile_no,full_name from `tabUser` where name=%s ", (doc.allocated_to), as_dict=True)       
        whatsapp_settings = frappe.db.sql(" select field,value from `tabSingles` where doctype=%s", ("WhatsApp Settings"), as_dict=True)
        
        for user in user_details:                       
            # SETTING THE HEADERS FOR THE API
            headers = {"Content-Type": "text/json", "Authorization": whatsapp_settings[0].value}                      

            # # URL OF THE API
            url = f"{whatsapp_settings[1].value}/{whatsapp_settings[10].value}/{whatsapp_settings[14].value}/sendTemplateMessage?whatsappNumber=91{user.mobile_no}"
            
            field_value = frappe.db.sql(" select custom_opportunity_name, industry, contact_mobile,contact_email,custom_equipment_name,request_type  from `tabOpportunity` where name=%s",doc.reference_name)  
    
            new_list = field_value[0][:1] + (user.full_name,) + field_value[0][1:]

            new_tuple , message = get_the_template()            

            # Create a list of dictionaries
            json_data = []

            # Iterate over the tuple and keys simultaneously
            for value, key in zip(new_list, new_tuple):
                # Replace None values with "-"
                if value is None:
                    value = "-"
                # Create a dictionary for the parameter
                parameter = {
                    "name": key,
                    "value": value
                }
                # Append the dictionary to the list
                json_data.append(parameter)

            template = "opportunity_alert_to_sales_person"
            # # SET THE PAYLOAD DATA FOR THE API JSON PAYLOAD
            payload = {
                "parameters": json_data,
                "broadcast_name": template,
                "template_name": template,
            } 

            # # SEND WHATSAPP MESSAGE POST REQUEST
            response = requests.post(url, json=payload, headers=headers) 
            
            if response.status_code == 200:                
               # Call The comment Create Function                
                doctype = doc.reference_type
                docname = doc.reference_name
                comment_type = "Info"
                set_comment(
                    doctype, docname, comment_type, template, json_data
            )
                

            


