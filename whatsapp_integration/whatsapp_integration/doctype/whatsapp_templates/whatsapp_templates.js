frappe.ui.form.on('WhatsApp Templates', {
    refresh: function(frm) {
        // console.log("🚀 Form Refreshed!");
        
        // Log selection_type value
        // console.log("📌 selection_type:", frm.doc.selection_type || "Blank");
        
        // Set fields to null if selection_type is blank
        if (!frm.doc.selection_type) {
            frm.set_value('select_doctype', '');
            frm.set_value('print_format', '');
            frm.set_value('print_format_send', 0);
        }

        if (frm.doc.select_doctype) {
            frm.trigger('select_doctype');
        }

        // Add event listener for the checkbox
        frm.fields_dict.print_format_send.df.onchange = function() {
            // console.log(frm.doc.print_format_send ? "✅ Print Format Send: Yes" : "❌ Print Format Send: No");

            // If checkbox is checked and a doctype is selected, fetch print formats
            if (frm.doc.print_format_send && frm.doc.select_doctype) {
                frm.trigger('fetch_print_formats');
            } else {
                // Clear print_format field if checkbox is unchecked
                frm.set_value('print_format', '');
            }
        };
    },

    selection_type: function(frm) {
        // Log selection_type value when changed
        // console.log("📌 selection_type changed to:", frm.doc.selection_type || "Blank");
        
        // Set fields to null if selection_type is blank
        if (!frm.doc.selection_type) {
            frm.set_value('select_doctype', '');
            frm.set_value('print_format', '');
            frm.set_value('print_format_send', 0);
        }
    },

    select_doctype: function(frm) {
        // Don't proceed if selection_type is blank
        if (!frm.doc.selection_type) {
            frm.set_value('select_doctype', '');
            frm.set_value('print_format', '');
            frm.set_value('print_format_send', 0);
            return;
        }

        if (!frm.doc.select_doctype) {
            frm.clear_table('field_mappings');
            frm.refresh_field('field_mappings');
            frm.doc.field_mappings.forEach(child => {
                child.field_name = null;
            });
            frm.refresh_field('field_mappings');
            return;
        }

        // console.log("🚀 Selected Doctype: ", frm.doc.select_doctype);

        // Fetch Metadata and Populate Dropdown Options
        frappe.model.with_doctype(frm.doc.select_doctype, () => {
            let meta = frappe.get_meta(frm.doc.select_doctype);
            if (!meta || !meta.fields) {
                // console.error("❌ Metadata not found for:", frm.doc.select_doctype);
                return;
            }

            let field_options = meta.fields.map(field => field.fieldname);
            // console.log("📌 Field Options: ", field_options);

            if (frm.fields_dict.field_mappings) {
                frm.fields_dict.field_mappings.grid.update_docfield_property('field_name', 'options', field_options.join('\n'));
            }

            frm.doc.field_mappings.forEach(child => {
                if (child.field_name && field_options.includes(child.field_name)) {
                    // console.log("✅ Retained Field Name:", child.field_name);
                } else {
                    // console.log("❌ Invalid Field Name, Resetting:", child.field_name);
                    child.field_name = null;
                }
            });

            frm.refresh_field('field_mappings');
        });

        // Fetch API Data & Add Rows without Duplicates
        frappe.call({
            method: 'whatsapp_integration.api.get_the_template.get_the_variable',
            args: { template: frm.docname },
            callback: function(r) {
                if (r.message) {
                    // console.log("📌 API Field Mappings: ", r.message);
                    let existingKeys = frm.doc.field_mappings.map(child => child.whatsapp_variable);

                    r.message.forEach(field => {
                        if (!existingKeys.includes(field)) {
                            let child = frm.add_child('field_mappings');
                            child.whatsapp_variable = field;
                        }
                    });

                    frm.refresh_field('field_mappings');
                }
            }
        });

        // If checkbox is already checked, fetch print formats
        if (frm.doc.print_format_send) {
            frm.trigger('fetch_print_formats');
        }
    },

    field_mappings_add: function(frm) {
        // Don't proceed if selection_type is blank
        if (!frm.doc.selection_type) {
            return;
        }

        if (frm.doc.select_doctype) {
            frappe.model.with_doctype(frm.doc.select_doctype, () => {
                let meta = frappe.get_meta(frm.doc.select_doctype);
                let field_options = meta.fields.map(field => field.fieldname);

                frm.fields_dict.field_mappings.grid.update_docfield_property('field_name', 'options', field_options.join('\n'));
                frm.refresh_field('field_mappings');
            });
        }
    },

    // New method to fetch print formats
    fetch_print_formats: function(frm) {
        // Don't proceed if selection_type is blank
        if (!frm.doc.selection_type || !frm.doc.select_doctype) {
            return;
        }

        // Set the filter for the print_format Link field
        frm.set_query('print_format', () => {
            return {
                filters: {
                    doc_type: frm.doc.select_doctype
                }
            };
        });

        // Clear the print_format field if no matching formats are found
        frappe.call({
            method: 'frappe.client.get_list',
            args: {
                doctype: 'Print Format',
                filters: { doc_type: frm.doc.select_doctype },
                fields: ['name']
            },
            callback: function(r) {
                if (!r.message || r.message.length === 0) {
                    frm.set_value('print_format', '');
                }
            }
        });
    }
});