


import frappe
from frappe.model.document import Document
import requests
import re
import os
from frappe import _


class WhatsAppTemplates(Document):
    # print("WhatsApp Templates Document Initialized")
    def validate(self):
        self.validate_default_template()
        self.generate_custom_override()

    def validate_default_template(self):
        # print("Validating WhatsApp Template Document")
        # Only perform this check if current record has is_default_template enabled
        if self.is_default_template:
            # Check if another template exists for the same doctype with default enabled
            existing = frappe.db.exists(
                "WhatsApp Templates",
                {
                    "select_doctype": self.select_doctype,
                    "is_default_template": 1,
                    "name": ["!=", self.name],  # exclude self from the check
                }
            )
            # print("Existing template found:", existing)
            if existing:
                frappe.throw(
                    _("Default template already exists for Doctype <b>{0}</b>. Uncheck 'Is Default Template' from the other template before saving.")
                    .format(self.select_doctype),
                    title=_("Is Default Template Conflict")
                )

    def generate_custom_override(self):
        if not self.select_doctype:
            return

        selected_doctype = self.select_doctype
        class_name = f"Custom{selected_doctype.replace(' ', '')}"
        meta = frappe.get_meta(selected_doctype)
        module = meta.module

        # Generate file paths
        file_base = selected_doctype.lower().replace(" ", "_")
        filename = f"custom_{file_base}.py"
        filepath = frappe.get_app_path("whatsapp_integration", "overrides", filename)

        # Delete old override files and clear hooks
        self._cleanup_old_overrides()
        self._clear_hooks()

        # Generate file content
        file_content = self._generate_override_file_content(selected_doctype, class_name, module, file_base)
        with open(filepath, "w") as f:
            f.write(file_content)

        # Update hooks.py
        update_hooks(selected_doctype, filename, class_name)

        # Store current doctype for future reference
        self._old_doctype = selected_doctype

        # frappe.msgprint(_("Override file updated for {0}").format(selected_doctype))

    def _cleanup_old_overrides(self):
        overrides_dir = frappe.get_app_path("whatsapp_integration", "overrides")
        for f in os.listdir(overrides_dir):
            if f.startswith("custom_") and f.endswith(".py"):
                os.remove(os.path.join(overrides_dir, f))
                # frappe.msgprint(_("Deleted old override file: {0}").format(f))

    def _clear_hooks(self):
        hooks_path = frappe.get_app_path("whatsapp_integration", "hooks.py")
        with open(hooks_path, "r") as f:
            hooks_code = f.read()

        # Remove entire dynamic_override_doctype_class dictionary
        hooks_code = re.sub(r"dynamic_override_doctype_class\s*=\s*\{.*?\}", "dynamic_override_doctype_class = {}", hooks_code, flags=re.DOTALL)

        with open(hooks_path, "w") as f:
            f.write(hooks_code)

        # frappe.msgprint(_("Cleared all existing entries from hooks.py"))

    def _generate_override_file_content(self, selected_doctype, class_name, module, file_base):
        app_name = get_app_name_from_module(module)
        original_class = selected_doctype.replace(" ", "")
        module_path = f"from {app_name}.{module.lower().replace(' ', '_')}.doctype.{file_base}.{file_base} import {original_class}"

        return f'''import frappe
import requests
import json
{module_path}
from frappe import _
from whatsapp_integration.common_utils import get_customer_contact, generate_pdf_url, send_whatsapp_message

class {class_name}({original_class}):
    def on_submit(self):
        super().on_submit()

        template_name = frappe.db.get_value(
            "WhatsApp Templates",
            filters={{"select_doctype": "{selected_doctype}", "is_default_template": 1}},
            fieldname="name"
        )
        # frappe.msgprint(_("Template name fetched : {{0}}").format(template_name))

        whatsapp_template = frappe.get_doc("WhatsApp Templates", template_name)

        if not whatsapp_template:
            frappe.msgprint(_("No WhatsApp Template Found!"))
            return

        contact_number = get_customer_contact(self, self.title)
        if not contact_number:
            frappe.msgprint(_("No contact found for customer {{0}}").format(self.title))
            return

        field_mappings = [
            {{"whatsapp_variable": row.whatsapp_variable, "field_name": row.field_name}}
            for row in whatsapp_template.field_mappings
        ]

        parameters = []
        for mapping in field_mappings:
            value = self.get(mapping["field_name"]) or ""
            parameters.append({{"name": mapping["whatsapp_variable"], "value": str(value)}})

        if whatsapp_template.print_format:
            pdf_url = generate_pdf_url(self, whatsapp_template)
            # frappe.msgprint(_("PDF: {{0}}").format(pdf_url))
            static_url = "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
            site_url = frappe.utils.get_url()
            if '127.0.0.1' in site_url:
                parameters.append({{"name": "headerType", "value": static_url}})
            else:
                parameters.append({{"name": "headerType", "value": pdf_url}})

        message_payload = {{
            "template_name": template_name,
            "broadcast_name": "1",
            "parameters": parameters
        }}

        send_whatsapp_message(self, contact_number, message_payload)
'''

def get_app_name_from_module(module_name):
    """Returns the app name for a given module"""
    return frappe.db.get_value("Module Def", module_name, "app_name")

def update_hooks(doctype, filename, class_name):
    hooks_path = frappe.get_app_path("whatsapp_integration", "hooks.py")

    with open(hooks_path, "r") as f:
        hooks_code = f.read()

    dict_key = "dynamic_override_doctype_class"
    pattern = rf"{dict_key}\s*=\s*\{{(.*?)\}}"
    match = re.search(pattern, hooks_code, re.DOTALL)

    new_entry = f'"{doctype}": "whatsapp_integration.overrides.{filename[:-3]}.{class_name}"'

    if match:
        existing_body = match.group(1).strip()

        # Remove existing entry if it exists
        existing_body = re.sub(rf'"{doctype}".*?,?\n?', '', existing_body)
        existing_body = existing_body.strip()

        # Add new entry
        updated_body = f"{existing_body},\n    {new_entry}" if existing_body else f"    {new_entry}"
        updated_dict = f"{dict_key} = {{\n{updated_body}\n}}"
        hooks_code = re.sub(pattern, updated_dict, hooks_code, flags=re.DOTALL)
    else:
        # Add the dictionary from scratch if not found
        updated_dict = f"\n{dict_key} = {{\n    {new_entry}\n}}\n"
        hooks_code += updated_dict

    with open(hooks_path, "w") as f:
        f.write(hooks_code)

 
@frappe.whitelist(allow_guest=True)
def get_templates():
    access_token, api_endpoint, name_type, version = whatsapp_keys_details()

    # Construct the API URL for fetching message templates
    url = f"{api_endpoint}/{name_type}/{version}/getMessageTemplates"
    headers = {"Content-Type": "application/json", "Authorization": access_token}

    # Make a request to the WhatsApp API to get message templates
    response = requests.post(url, headers=headers)
    data = response.json()

    # Check if messageTemplates key is present in the response data
    if "messageTemplates" in data:
        templates = data["messageTemplates"]
        all_templates_available = True

        # Iterate through each template in the response
        for template in templates:
            # Skip templates with status DRAFT
            if template["status"] == "DRAFT":
                continue

            # Extract relevant information from the template
            element_name = template["elementName"]
            status = template["status"]
            body = template["bodyOriginal"]
            header = template["header"]
            img = header.get("mediaFromPC") if header else None

            # Check if the template already exists in the database
            existing_template = frappe.get_all(
                "WhatsApp Templates",
                filters={
                    "template_name": element_name,
                    "status": status,
                    "message": body,
                },
                fields=["name"],
            )

            # If the template doesn't exist, create a new one
            if not existing_template:
                all_templates_available = False
                new_template = frappe.new_doc("WhatsApp Templates")
                new_template.template_name = element_name
                new_template.status = status
                new_template.message = body
                new_template.image = img
                new_template.insert(ignore_permissions=True)
                frappe.db.commit()

        # Display a message based on template availability
        if all_templates_available:
            frappe.msgprint("All templates are available.")
        else:
            frappe.msgprint("Some templates are not available.")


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
