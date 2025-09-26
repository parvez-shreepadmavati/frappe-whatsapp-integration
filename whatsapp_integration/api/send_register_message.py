import frappe
import requests
import json



@frappe.whitelist(allow_guest=True)
def send_register_message(name='', number='', types=''):
    global template
    enabled = frappe.db.get_single_value('WhatsApp Settings', 'enabled')
    
    if enabled == 0:
        return 'Your WhatsApp api key is not set or may be disabled'
    wa_name = ''
    if types == 'supplier':
        template = 'register_template_for_suplier'
        wa_name = 'supplier_name'
    elif types == 'customer':
        template = 'customer_registration_template'
        wa_name = 'name'
    number = int(number)
    bt = [{"name": wa_name, "value": name}]
    access_token, api_endpoint, name_type, version = whatsapp_keys_details()
    headers = {
        "Content-Type": "text/json",
        "Authorization": access_token
    }
    url = f"{api_endpoint}/{name_type}/{version}/sendTemplateMessage?whatsappNumber=91{number}"
    payload = {
        "parameters": bt,
        "broadcast_name": template,
        "template_name": template
    }
    response = requests.post(url, json=payload, headers=headers)
    
    # comment(number, template_name=template, bt=bt)
    data = json.loads(response.text)
    return data['validWhatsAppNumber'], number, template, bt




def whatsapp_keys_details():
    access_token = frappe.db.get_single_value('WhatsApp Settings', 'access_token')
    api_endpoint = frappe.db.get_single_value('WhatsApp Settings', 'api_endpoint')
    name_type = frappe.db.get_single_value('WhatsApp Settings', 'name_type')
    version = frappe.db.get_single_value('WhatsApp Settings', 'version')
    return access_token, api_endpoint, name_type, version
