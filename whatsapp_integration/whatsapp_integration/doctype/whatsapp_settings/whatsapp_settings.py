# Copyright (c) 2024, Palak Padalia and contributors
# For license information, please see license.txt

import frappe
import os
from frappe.model.document import Document
from frappe.utils import get_bench_path

class WhatsAppSettings(Document):
    def on_update(self):
        self.sync_js_files_and_hooks()

    def get_js_directory(self):
        """Returns the public/js directory path inside the app."""
        bench_path = get_bench_path()
        return os.path.join(bench_path, "apps", "whatsapp_integration", "whatsapp_integration", "public", "js", "whatsapp_modules")

    def get_hooks_file_path(self):
        """Returns the hooks.py file path."""
        bench_path = get_bench_path()
        return os.path.join(bench_path, "apps", "whatsapp_integration", "whatsapp_integration", "hooks.py")

    def get_existing_doctypes(self):
        """Reads hooks.py and returns a dictionary of doctype_js entries without affecting other developers' entries."""
        hooks_file = self.get_hooks_file_path()

        with open(hooks_file, "r") as file:
            lines = file.readlines()

        start_index, end_index = -1, -1
        for i, line in enumerate(lines):
            if "dynamic_js" in line:
                start_index = i
            if start_index != -1 and "}" in line:
                end_index = i
                break

        if start_index == -1 or end_index == -1:
            frappe.throw("Could not find dynamic_js in hooks.py")

        existing_doctypes = {}
        for line in lines[start_index + 1:end_index]:
            if ":" in line:
                key, value = line.strip().split(":", 1)
                key = key.strip().strip('"')
                value = value.strip().strip(',').strip('"')
                existing_doctypes[key] = value  # Preserve existing entries

        return existing_doctypes, start_index, end_index, lines

    def sync_js_files_and_hooks(self):
        """Creates or deletes JS files and updates hooks.py only for changed DocTypes."""
        js_dir = self.get_js_directory()
        hooks_file = self.get_hooks_file_path()
        os.makedirs(js_dir, exist_ok=True)

        # Get existing Doctype entries from hooks.py
        existing_doctypes, start_index, end_index, lines = self.get_existing_doctypes()

        # Get selected Doctypes from multi-select field
        selected_doctypes = {row.get("option_name") for row in self.multi_select_options if row.get("option_name")}

        # Find added and removed Doctypes (only from our own entries)
        existing_whatsapp_doctypes = {
            dt: path for dt, path in existing_doctypes.items() if path.startswith("public/js/whatsapp_modules/")
        }
        added_doctypes = selected_doctypes - set(existing_whatsapp_doctypes.keys())
        removed_doctypes = set(existing_whatsapp_doctypes.keys()) - selected_doctypes

        # Create JS file for newly added Doctypes
        for doctype in added_doctypes:
            file_name = f"{doctype.lower().replace(' ', '_')}.js"
            js_file_path = os.path.join(js_dir, file_name)

            if not os.path.exists(js_file_path):
                with open(js_file_path, "w") as js_file:
                    js_file.write(f'''frappe.ui.form.on("{doctype}", {{
  refresh(frm) {{
    console.log("{doctype} Form Refreshed");
    
    // Remove any existing WhatsApp UI to prevent duplicates
    removeWhatsAppUI();

    // Only create the WhatsApp UI when the form is not in "new" state
    if (!frm.is_new()) {{
      createWhatsAppUI(frm);
    }}
  }}
}});

// Remove WhatsApp icon & container when navigating away from {doctype} form
frappe.router.on("change", function() {{
  removeWhatsAppUI();
}});
''')
                frappe.msgprint(f"Created {file_name}", indicator="green", alert=True)

            existing_doctypes[doctype] = f"public/js/whatsapp_modules/{file_name}"  # Add entry

        # Remove JS file for deleted Doctypes
        for doctype in removed_doctypes:
            file_name = f"{doctype.lower().replace(' ', '_')}.js"
            js_file_path = os.path.join(js_dir, file_name)

            if os.path.exists(js_file_path):
                os.remove(js_file_path)
                frappe.msgprint(f"Deleted {file_name}", indicator="red", alert=True)

            existing_doctypes.pop(doctype, None)  # Remove from hooks

        # Update hooks.py file (keeping other developers' entries intact)
        updated_lines = lines[:start_index + 1]  # Keep everything before doctype_js
        for key, value in existing_doctypes.items():
            updated_lines.append(f'    "{key}": "{value}",\n')
        updated_lines.append("}\n")
        updated_lines.extend(lines[end_index + 1:])  # Keep everything after doctype_js

        with open(hooks_file, "w") as file:
            file.writelines(updated_lines)

        # frappe.msgprint("hooks.py updated successfully.", indicator="green", alert=True)
