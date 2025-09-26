frappe.ui.form.on("Address", {
  refresh(frm) {
    // console.log("Address Form Refreshed");
    
    // Remove any existing WhatsApp UI to prevent duplicates
    removeWhatsAppUI();

    // Only create the WhatsApp UI when the form is not in "new" state
    if (!frm.is_new()) {
      createWhatsAppUI(frm);
    }
  }
});

// Remove WhatsApp icon & container when navigating away from Address form
frappe.router.on("change", function() {
  removeWhatsAppUI();
});
