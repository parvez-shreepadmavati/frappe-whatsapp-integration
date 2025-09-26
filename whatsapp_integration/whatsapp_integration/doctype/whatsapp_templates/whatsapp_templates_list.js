frappe.listview_settings['WhatsApp Templates'] = {
    onload: function (listview) {
        listview.page.add_inner_button('Get New Templates', function () {
            frappe.call({
                method: 'whatsapp_integration.whatsapp_integration.doctype.whatsapp_templates.whatsapp_templates.get_templates',
                freeze: true, // Freeze the UI during the request
                callback: function (response) {
                    if (response.message) {
                        // Log the response message to the console
                        console.log(response.message);
                    }
                }
            });
        });
    }
};
