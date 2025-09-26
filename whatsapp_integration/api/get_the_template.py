import datetime
import json
import re
from frappe.utils import now, getdate
import frappe
import requests


# GET THE TEMPLATE FUNCTION
@frappe.whitelist()
def get_the_template(template, doctype, doctype_id):    
    doc = frappe.get_doc("WhatsApp Templates", template)

    # SETTING THE PATTERN TO GET THE FIELD OF THE TEMPLATE MESSAGE
    pattern = r"{{(.*?)}}"

    # MAKE THYE LIST OF THE FIELD
    matches = re.findall(pattern, doc.message)
    

    # GET ALL FIELD NAME FORM DOCTYPE
    meta = frappe.get_meta(doctype)
    field_names = [field.fieldname for field in meta.fields]


    # Supplier Full Name Get    
    lead_name = frappe.get_value("Lead", doctype_id, "lead_name")

    return matches, field_names, lead_name

@frappe.whitelist()
def get_the_variable(template):    
    doc = frappe.get_doc("WhatsApp Templates", template)

    # SETTING THE PATTERN TO GET THE FIELD OF THE TEMPLATE MESSAGE
    pattern = r"{{(.*?)}}"

    # MAKE THYE LIST OF THE FIELD
    matches = re.findall(pattern, doc.message)
    
    return matches