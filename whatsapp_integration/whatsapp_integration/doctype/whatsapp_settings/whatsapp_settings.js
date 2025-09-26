// Copyright (c) 2024, Palak Padalia and contributors
// For license information, please see license.txt


frappe.ui.form.on('WhatsApp Settings', {
    refresh(frm) {
        // Filter out child tables and single DocTypes from the multi_select_options field
        frm.fields_dict.multi_select_options.get_query = function(doc) {
            return {
                filters: [
                    ['DocType', 'issingle','=', 0], // Exclude child tables
                    ['DocType', 'istable', '=', 0] // Exclude single DocTypes
                ]
            };
        };
    }
});

// frappe.ui.form.on('WhatsApp Settings', {
// 	refresh: function(frm) {
//         frm.set_query("multi_select_options", function () {
//             return {
//                 filters: {
//                     istable: 0,
//                     issingle: 0
//                 }
//             }
//         }) 
// 	}
// });

// frappe.ui.form.on('WhatsApp Settings', {
//     refresh: function(frm) {
//         // Custom refresh logic
//     },
//     onload: function(frm) {
//         frm.set_query('multi_select_options', function() {
//             return {
//                 filters: {
//                     'is_child': 0,
//                     'is_single': 0
//                 }
//             };
//         });
//     }
// });

