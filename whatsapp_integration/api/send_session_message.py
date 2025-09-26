import datetime
import json
import re
from frappe.utils import now, getdate
import frappe
import requests

# IMPORT THE CREATE WHATSAPP LOG FUNCTION
from .create_whatsapp_message_log import create_whatsapp_message_log

# IMPORT THE WHATSAPP KEY DETAILS FROMN WHATSAPP SETTINGS FUNCTION
from .whatsapp_keys_details import whatsapp_keys_details
from requests.exceptions import ConnectionError


@frappe.whitelist()
def send_session_message(doctype, docname, number, message):
    # IF THE WHATSAPP SETTINGS ARE ENABLED
    if frappe.db.get_single_value("WhatsApp Settings", "enabled"):
        # GET THE REQUIRED API DETAILS FROM THE WHASTAPP SETTINGS
        access_token, api_endpoint, name_type, version = whatsapp_keys_details()

        # SETTING THE HEADERS FOR THE API
        headers = {"Content-Type": "text/json", "Authorization": access_token}

        # URL OF THE API
        url = f"{api_endpoint}/{name_type}/{version}/sendSessionMessage/91{number}?messageText={message}"

        # GET THE RESPONSE OF THE POST API
        response = requests.post(url, headers=headers)
        response_data = frappe.parse_json(response.text)
       
        # IF THE MESSAGE IS SENT SUCCESSFULLY
        try:
            if response.status_code == 200:
                # IF THE SESSION IS AVAILABLE
                if response_data.result:
                    # SAVE MESSAGE INTO THE WHATSAPP MESSAGE LOG
                    create_whatsapp_message_log(
                        number, doctype, docname, frappe.utils.now(), "", message
                    )
                else:
                    frappe.throw("You can't send a message unless the Lead responds.")


            # IF THE MESSAGE IS NOT SENT DUE TO SOME REASON IT WILL THROW AN ERROR MESSAGE
            elif response.status_code == 401:
                frappe.throw("Credentials are incorrect. Please check and try again.")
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
                "Failed to connect to the WhatsApp server. Please check your API Endpoint in whatsapp setting and try again."
            )

        return message

    # IF THE WHATSAPP SETTINGS ARE DISABLED IT WILL THROW AN ERROR MESSAGE
    else:
        frappe.throw("Your WhatsApp settings may be disabled")

    return message
