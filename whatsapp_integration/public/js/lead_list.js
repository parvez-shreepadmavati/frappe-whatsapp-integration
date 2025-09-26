frappe.listview_settings['Lead'].onload = function (listview) {
    const currentUserRoles = frappe.user_roles;
    const hasWhatsAppManagerRole = currentUserRoles.includes('WhatsApp Manager');
    const isAdmin = currentUserRoles.includes('Administrator');

    if (hasWhatsAppManagerRole || isAdmin) {
        listview.page.add_action_item(__("Send Whatsapp Template"), function () {
            SendBulkMessages(listview);
        });
    }
};

// FUNCTUION SendBulkMessages
function SendBulkMessages(listview) {

    // GET LIST OF ALL THE SELECTED ITEMS
    var CheckedList = listview.get_checked_items();

    // FRAPPE CALl FOR GET ALL THE TEMPLATE DATA
    var Alltemplate = []
    var template = []

    // FRAPPE CALL FOR THE TEMPLATES DATA
    frappe.call({
        method: "frappe.client.get_list",
        args: {
            doctype: 'WhatsApp Templates',
            fields: ['template_name'],
            limit_page_length: null,
            order_by: 'name asc',
        },

        // CALLBACK FRAPPE CALL FOR THE TEMPLATES DATA
        callback: function (response) {
            // MAKE A LIST OF ALL THE TEMPLETS FROM RESPONSE DATA 
            Alltemplate = response.message
            $.each(Alltemplate, function (index, element) {
                template.push(element.template_name);
            })

            // DIALOG BOX FOR SELECT TEMPLATE
            const SelectTemplateDialog = new frappe.ui.Dialog({
                title: "Select Template",
                fields: [
                    {
                        label: "Select Template",
                        fieldname: "select_template",
                        fieldtype: "Select",
                        options: template,  // Make sure 'template' is defined                        
                    },
                ],
                primary_action_label: "Select",

                // PRIMARY ACTION OF THE SELECT TEMPLATE DIALOG BOX
                primary_action(Templates_Values) {

                    // FORMATTING FOR FIELDS OF THE SELECTED TEMPLATE
                    var template_fields_name = [];
                    var template_fields = [];
                    var selected_template = Templates_Values.select_template

                    // FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE
                    frappe.call({
                        method: "whatsapp_integration.api.get_the_template.get_the_template",
                        args: {
                            template: selected_template,
                            doctype: frappe._original_title,
                            doctype_id: "null",
                        },
                        // CALLBACK FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE
                        callback: function (response) {
                            template_fields_name = response.message[0]

                            data = response.message[1].filter(item => typeof item === 'string' && !item.includes("custom_facebook_enquiry") && !item.includes("section") && !item.includes("tab") && !item.includes("html") && !item.includes("column_break") && !item.includes("col_break") && !item.includes("naming_series") && !item.includes("disabled")   && !item.includes("blog_subscriber") && !item.includes("unsubscribed"));
                            $.each(template_fields_name, function (index, item) {
                                if (item != 'supplier_name') {
                                    template_fields.push({
                                        label: "Dynamic",
                                        fieldname: "dynamic_" + item,
                                        fieldtype: "Check",
                                       
                                    });

                                    template_fields.push({
                                        label: item,
                                        fieldname: "select_" + item,
                                        fieldtype: "Select",
                                        options: data,
                                        depends_on: 'eval:doc.dynamic_' + item,
                                        mandatory_depends_on: "eval:doc.dynamic_" + item,
                                    });

                                    template_fields.push({
                                        label: item,
                                        fieldname: "data_" + item,
                                        fieldtype: "Data",
                                        depends_on: 'eval: !doc.dynamic_' + item,
                                        mandatory_depends_on: "eval:doc.dynamic_" + item,
                                    });
                                }

                                // If the current field is 'supplier_name', set a defoult dynamic field
                                else {
                                    template_fields.push({
                                        label: item,
                                        fieldname: "select_" + item,
                                        fieldtype: 'Select',
                                        options: data,
                                        mandatory_depends_on: "eval:doc.dynamic_" + item,
                                    });
                                }
                            });

                            // FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
                            const SendMessageDialog = new frappe.ui.Dialog({
                                title: "Send Message",
                                fields: template_fields,
                                primary_action_label: "Send",


                                // Filter out elements that start with "column_break"
              
                                // PRIMARY ACTION FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
                                primary_action(Fields_Values) {
                                    frappe.call({
                                        method: 'whatsapp_integration.api.send_bulk_whatsapp_template.send_bulk_whatsapp_template',
                                        args: {
                                            doctype: "Lead",
                                            template: selected_template,
                                            data: CheckedList,
                                            values: Fields_Values,
                                        },
                                        freeze: true,
                                        freeze_message: "Sending WhatsApp Bulk Message ...",
                                        callback: function (response) {
                                            // console.log("Success" + item.name)
                                            // frappe.show_alert("Successfully Sent WhatsApp Bulk Message")
                                            frappe.show_alert({
                                                message: __('Successfully Sent WhatsApp Bulk Message'),
                                                indicator: 'green'
                                            }, 5);
                                        }
                                    }); // END FRAPPE CALL FOR SEND WHATSAPP TEMPLATE                                    

                                    // HIDE FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
                                    SendMessageDialog.hide();

                                }, // END PRIMARY ACTION FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE

                            }); // END FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE

                            // SHOW FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
                            SendMessageDialog.show();

                        }, // END CALLBACK FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE

                    }); // END FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE

                    // HIDE THE DIALOG BOX
                    SelectTemplateDialog.hide();
                }, // END PRIMARY ACTION OF THE SELECT TEMPLATE DIALOG BOX
            }); // END DIALOG BOX FOR SELECT TEMPLATE
            // SHOW DIALOG BOX FOR SELECT TEMPLATE
            SelectTemplateDialog.show();
        }, // END CALLBACK FRAPPE CALL FOR THE TEMPLATES DATA
    }); // END FRAPPE CALL FOR THE TEMPLATES DATA
} // END FUNCTION SendBulkMessages