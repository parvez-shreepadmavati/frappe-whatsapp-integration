import datetime

# import re
# from frappe.utils import now, getdate
import frappe
import requests
import time
import json

# IMPORT THE CREATE WHATSAPP LOG FUNCTION
from .create_whatsapp_message_log import create_whatsapp_message_log

# IMPORT THE WHATSAPP KEY DETAILS FROMN WHATSAPP SETTINGS FUNCTION
from .whatsapp_keys_details import whatsapp_keys_details
from requests.exceptions import ConnectionError


# SEND WHATSAPP TEMPLATE
@frappe.whitelist()
def send_whatsapp_template(doctype, template, data, values=""):
    list_of_data = json.loads(data)   
 
    for lead_info in list_of_data:
        # IF THE WHATSAPP SETTINGS ARE ENABLED
        if frappe.db.get_single_value("WhatsApp Settings", "enabled"):
            # GET THE REQUIRED API DETAILS FROM THE WHASTAPP SETTINGS
            access_token, api_endpoint, name_type, version = whatsapp_keys_details()

            # SETTING THE HEADERS FOR THE API
            headers = {"Content-Type": "text/json", "Authorization": access_token}

            # URL OF THE API
            url = f"{api_endpoint}/{name_type}/{version}/sendTemplateMessage?whatsappNumber=91{lead_info['whatsapp_no']}"           
      
            # CONVERT THE VALUES DATA INTO JSON FORMATE TO DICTIONARY
            values_dict = frappe.parse_json(values) 

            static_data = {key[5:]: value for key, value in values_dict.items() if key.startswith('data')}        
            dynamic_data = {key[7:]: value for key, value in values_dict.items() if key.startswith('select')}
            

            if dynamic_data:
                column_string = ", ".join(dynamic_data.values())
                column_keys = list(dynamic_data.keys())
                # Use placeholders for dynamic values in the SQL query
                dynamic_data_doctype = frappe.db.sql(
                    "SELECT {0} FROM `tabLead` WHERE name=%s".format(column_string),
                    (str(lead_info["name"])),
                    as_dict=True,
                )

                column_values = []
                for i in dynamic_data_doctype:
                    values = [
                        value.strip()
                        for value in ", ".join(
                            str(value) for value in i.values()
                        ).split(",")
                    ]
                    column_values.extend(values)

                result_dict = {}
                # Iterate over each key and value pair
                for key, value in zip(column_keys, column_values):
                    # Update the value for the key
                    result_dict[key] = value

                final_data = result_dict.copy()  # Make a copy of static_data
                final_data.update(
                    static_data
                )  # Update final_data with the contents of result_dict

            # GET THE TEMPLATE DATA AND MESSAGE
            template_doc = frappe.get_doc("WhatsApp Templates", template)
            message = template_doc.message

            # FORMATE THE DATA AS PER THE WATI API PAYLOAD
            data = []
            if dynamic_data:
                for key, value in final_data.items():
                    temp = {}
                    temp["name"] = key
                    temp["value"] = value
                    data.append(temp)

                    # REPLACE ALL THE VALUES INSIDE {{}} AND MAKE THE MESSAGE AS SAME AS THE USER WILL RECEIVE
                    placeholder = f"{{{{{key}}}}}"
                    message = message.replace(placeholder, str(value))
            else:
                for key, value in static_data.items():
                    temp = {}
                    temp["name"] = key
                    temp["value"] = value
                    data.append(temp)

                    # REPLACE ALL THE VALUES INSIDE {{}} AND MAKE THE MESSAGE AS SAME AS THE USER WILL RECEIVE
                    placeholder = f"{{{{{key}}}}}"
                    message = message.replace(placeholder, str(value))

            # SET THE PAYLOAD DATA FOR THE API JSON PAYLOAD

            payload = {
                "parameters": data,
                "broadcast_name": template,
                "template_name": template,
            }

            # SEND WHATSAPP MESSAGE POST REQUEST
            try:
                response = requests.post(url, json=payload, headers=headers)

                if response.status_code == 200:
                    # SAVE MESSAGE INTO THE WHATSAPP MESSAGE LOG & Bulk Message Log Update
                        create_whatsapp_message_log(
                            lead_info["whatsapp_no"],
                            doctype,
                            lead_info["name"],
                            frappe.utils.now(),
                            template,
                            message,
                        )      

                # IF THE MESSAGE IS NOT SENT DUE TO SOME REASON IT WILL THROW AN ERROR MESSAGE
                elif response.status_code == 401:
                    frappe.throw(
                        "Credentials are incorrect. Please check and try again."
                    )
                elif response.status_code == 404:
                    frappe.throw(
                        "The requested resource was not found. Please check your credentials and try again"
                    )
                elif response.status_code == 500:
                    frappe.throw(
                        "Internal server error occurred while sending the WhatsApp message."
                    )
                    
                elif response.status_code == 400:
                     frappe.throw("Please enter all required details.")
                else:
                    frappe.throw(
                        "There was an error while sending the WhatsApp message."
                    )
                    message = False
            except ConnectionError:
                frappe.throw(
                    "Failed to connect to the WhatsApp server. Please check your API Endpoint in whatsapp setting and try again"
                )
        # IF THE WHATSAPP SETTINGS ARE DISABLED IT WILL THROW AN ERROR MESSAGE
        else:
            frappe.throw("Your WhatsApp settings may be disabled")
            
    return message
