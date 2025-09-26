import frappe
import json
import requests
from frappe import _


def get_customer_contact(self, title):
    """Fetch the contact number of the customer."""
    contact = frappe.get_all("Contact", filters={"link_name":self.title}, fields=["name"])
    if contact:
        contact_doc = frappe.get_doc("Contact", contact[0].name)
        phone_numbers = [phone.phone for phone in contact_doc.phone_nos if phone.phone]
        return phone_numbers[0] if phone_numbers else None
    return None

def generate_pdf_url(self, whatsapp_template):
    """Generate PDF URL for Sales Invoice."""
    site_url = frappe.utils.get_url()  # Get base site URL
    return (
        f"{site_url}/api/method/frappe.utils.print_format.download_pdf?"
        f"doctype={frappe.utils.quote(whatsapp_template.select_doctype)}&"
        f"name={frappe.utils.quote(self.name)}&"
        f"format={frappe.utils.quote(whatsapp_template.print_format)}&"
        "no_letterhead=0"
    )

def send_whatsapp_message(self, phone_number, message_payload):
    """Send a WhatsApp message using the WATI API with the given payload."""
    payload = json.dumps(message_payload)
    # print("payload", payload)
    # frappe.msgprint(_("payload {0}").format(payload))
    try:
        # Fetch WhatsApp settings from Frappe
        whatsapp_settings = frappe.get_doc("WhatsApp Settings")
        access_token = whatsapp_settings.access_token
        api_endpoint = whatsapp_settings.api_endpoint
        version = whatsapp_settings.version
        name_type = whatsapp_settings.name_type

        # Construct the full API URL
        api_url = f"{api_endpoint}/{name_type}/{version}/sendTemplateMessage?whatsappNumber={phone_number}"
        # frappe.msgprint(_("WhatsApp api url {0}").format(api_url))

        # Convert payload to JSON string
        payload = json.dumps(message_payload)
        # frappe.msgprint(_("payload {0}").format(payload))

        # Set headers
        headers = {
            "Content-Type": "application/json-patch+json",
            "Authorization": f"{access_token}"
        }
        # frappe.msgprint(_("headers {0}").format(headers))
        # Send the POST request
        response = requests.post(api_url, data=payload, headers=headers)

        # Handle response
        if response.status_code == 200:
            frappe.msgprint(_("WhatsApp message sent successfully to {0}").format(phone_number))
        else:
            frappe.msgprint(_("Failed to send WhatsApp message. Response: {0}").format(response.text))
            frappe.log_error(_("WATI API Error: {0}").format(response.text), "WhatsApp Send Error")

    except Exception as e:
        frappe.log_error(_("Failed to send WhatsApp message: {0}").format(str(e)), "WhatsApp Send Error")
        frappe.msgprint(_("Failed to send WhatsApp message. Please check the logs for details."))

