import frappe
import requests
import json
from erpnext.accounts.doctype.sales_invoice.sales_invoice import SalesInvoice
from frappe import _
from whatsapp_integration.common_utils import get_customer_contact, generate_pdf_url, send_whatsapp_message

class CustomSalesInvoice(SalesInvoice):
    def on_submit(self):
        super().on_submit()

        template_name = frappe.db.get_value(
            "WhatsApp Templates",
            filters={"select_doctype": "Sales Invoice", "is_default_template": 1},
            fieldname="name"
        )
        # frappe.msgprint(_("Template name fetched : {0}").format(template_name))

        whatsapp_template = frappe.get_doc("WhatsApp Templates", template_name)

        if not whatsapp_template:
            frappe.msgprint(_("No WhatsApp Template Found!"))
            return

        contact_number = get_customer_contact(self, self.title)
        if not contact_number:
            frappe.msgprint(_("No contact found for customer {0}").format(self.title))
            return

        field_mappings = [
            {"whatsapp_variable": row.whatsapp_variable, "field_name": row.field_name}
            for row in whatsapp_template.field_mappings
        ]

        parameters = []
        for mapping in field_mappings:
            value = self.get(mapping["field_name"]) or ""
            parameters.append({"name": mapping["whatsapp_variable"], "value": str(value)})

        if whatsapp_template.print_format:
            pdf_url = generate_pdf_url(self, whatsapp_template)
            # frappe.msgprint(_("PDF: {0}").format(pdf_url))
            static_url = "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
            site_url = frappe.utils.get_url()
            if '127.0.0.1' in site_url:
                parameters.append({"name": "headerType", "value": static_url})
            else:
                parameters.append({"name": "headerType", "value": pdf_url})

        message_payload = {
            "template_name": template_name,
            "broadcast_name": "1",
            "parameters": parameters
        }

        send_whatsapp_message(self, contact_number, message_payload)
