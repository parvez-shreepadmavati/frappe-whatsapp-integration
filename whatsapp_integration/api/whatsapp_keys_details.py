import datetime
import json
import re
from frappe.utils import now, getdate
import frappe
import requests

# GET THE KEY DETAILS FROM THE WHATSAPP SETTINGS
@frappe.whitelist(allow_guest=True)
def whatsapp_keys_details():
    # Define the keys to retrieve from the database
    keys_to_retrieve = ["access_token", "api_endpoint", "name_type", "version"]

    # Use a dictionary comprehension to retrieve values from the database
    api_details = {
        key: frappe.db.get_single_value("WhatsApp Settings", key)
        for key in keys_to_retrieve
    }

    # Unpack the values from the dictionary and return them
    return (
        api_details["access_token"],
        api_details["api_endpoint"],
        api_details["name_type"],
        api_details["version"],
    )