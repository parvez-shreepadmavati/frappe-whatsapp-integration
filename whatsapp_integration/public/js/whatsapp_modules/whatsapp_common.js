
// FUNCTION TO GET THE WHATSAPP TEMPLATE DATA
function GetTheWhatsappTemplateFunction() {
  // console.log("GetTheWhatsappTemplateFunction");
  // GET ALL THE TEMPLETS DATA FROM DOCTYPE WHATSAPP TEMPLATES
  var Alltemplate = [];
  var template = [];

  // FRAPPE CALL FOR THE TEMPLATES DATA
  frappe.call({
    method: "frappe.client.get_list",
    args: {
      doctype: "WhatsApp Templates",
      fields: ["template_name"],
      limit_page_length: null,
      order_by: "name asc",
    },
    // CALLBACK FRAPPE CALL FOR THE TEMPLATES DATA
    callback: function (response) {
      // MAKE A LIST OF ALL THE TEMPLETS FROM RESPONSE DATA
      Alltemplate = response.message;
      $.each(Alltemplate, function (index, element) {
        template.push(element.template_name);
      });
    }, // END CALLBACK FRAPPE CALL FOR THE TEMPLATES DATA
  }); // END FRAPPE CALL FOR GET WHATSAPP TEMPLATES LIST
  
  return template;
}

// FUNCTION TO DISPLAY MESSAGES
function DisplayMessageFunction(MessageText, MessageTime) {
  // console.log("DisplayMessageFunction");
  // IF THE MESSAGE TIME IS NOT GIVEN IT WILL TAKE CURRENT TIME
  if (!MessageTime) {
    MessageTime = frappe.datetime.now_datetime();
  }
  // MESSAGE CONTAINER DIV
  MessageDiv = $("<div>")
    .css("background-color", "#E0F6CA")
    .css("padding", "10px")
    .css("text-align", "left")
    .css("border-radius", "10px")
    .css("max-width", "300px")
    .css("width", "fit-content")
    .css("margin", "10px 10px 10px auto")
    .css("position", "relative")
    .css("color", "#000000")
    .appendTo(MessageContainer);

  // RIGHT ARROW UI
  var RightArrow = $("<span>")
    .css("display", "block")
    .css("height", "12px")
    .css("width", "12px")
    .css("background", "rgb(220, 248, 198)")
    .css("position", "absolute")
    .css("right", "-4px")
    .css("top", "0px")
    .css("transform", "skewX(322deg)")
    .css("border-radius", "2px")
    .appendTo(MessageDiv);

  // MESSAGE TEXT ELEMENT
  var TextContent = $("<pre>")
    .css("margin-bottom", "0px")
    .css("width", "fit-content")
    .css("color", "#000000")
    .css("font-size", "100%")
    .css("font-family", "sans-serif")
    .text(MessageText)
    .appendTo(MessageDiv);

  // MESSAGE TIME ELEMENT
  MessageTime = $("<p>")
    .css("margin-bottom", "-10px")
    .css("text-align", "end")
    .css("font-size", "10px")
    .css("color", "#4C4C4C")
    .text(convertDateTimeFormatFunction(MessageTime))
    .appendTo(MessageDiv);

  // IT WILL SCROLL DOWN DIV TO THE LATEST MESSAGE
  MessageContainer.scrollTop(MessageContainer.prop("scrollHeight"));
}

// validated with numbers FUNCTION TO GET MESSAGE HISTORY
function Get_Message_History_Function(frm) {
    // console.log("GetMessageHistoryFunction calling....");
    var docname = frm.doc.name;
    var doctype = frm.doc.doctype;
    var numbers = [];

    // Scan all fields for potential contact numbers
    $.each(frm.doc, function (field, value) {
        if (typeof value === "string" && value.match(/^\+?\d{10,15}$/)) {
            numbers.push(value.trim()); // Store all valid numbers
        }
    });

    if (numbers.length === 0) {
        frappe.msgprint(__("No valid WhatsApp number found for this document."));
        return;
    }

    // If multiple numbers exist, let the user choose
    var selectedNumber = numbers[0]; // Default to first number
    if (numbers.length > 1) {
        frappe.prompt(
            [
                {
                    label: __("Select WhatsApp Number"),
                    fieldname: "selected_number",
                    fieldtype: "Select",
                    options: numbers,
                    reqd: 1,
                },
            ],
            function (values) {
                CallWhatsAppAPI(doctype, docname, values.selected_number);
            },
            __("Multiple Contact Numbers Found"),
            __("Continue")
        );
    } else {
        // Only one number, proceed
        CallWhatsAppAPI(doctype, docname, selectedNumber);
    }
}

// active FUNCTION TO GET MESSAGE HISTORY
function GetMessageHistoryFunction(frm) {
  // FRAPPE CALL FOR GET THE MESSAGE HISTORY
  frappe.call({
    method:
      "whatsapp_integration.api.get_message_history.get_message_history",
    args: {
      doctype: frm.doctype,
      docname: frm.doc.name,
      number: frm.doc.phone,
    },

    // CALLBACK FUNCTION FRAPPE CALL FOR GET THE MESSAGE HISTORY
    callback: function (response) {
      // MESSAGE HISTORY ARRAY
      var MessageHistory = response.message;
      MessageContainer.html(""); 

      // IF THERE IS ANY DATA IN MESSAGE HISTORY
      if (MessageHistory) {
        $.each(MessageHistory, function (index, data) {
          // CALL THE DISPLAY MESSAGE FUNCTION
          DisplayMessageFunction(data.message, data.sent_date);
        });
      }
    },
  }); // END FRAPPE CALL FOR GET THE MESSAGE HISTORY
} // END FUNCTION TO GET MESSAGE HISTORY

// FUNCTION TO CALL THE WHATSAPP API
function CallWhatsAppAPI(doctype, docname, number) {
    // console.log("CallWhatsAppAPI called");
    frappe.call({
        method: "whatsapp_integration.api.get_message_history.get_message_history",
        args: { doctype, docname, number },
        callback: function (response) {
            var MessageHistory = response.message;
            MessageContainer.html("");
            // console.log(MessageHistory);

            if (MessageHistory) {
                $.each(MessageHistory, function (index, data) {
                    DisplayMessageFunction(data.message, data.sent_date);
                });
            }
        },
    });
}

// FUNCTION TO SEND TEMPLATE MESSAGE
function SendTemplateMessageFunction(frm, TemplateFields, SelectedTemplate) {
  // console.log("SendTemplateMessageFunction", frm.doc.name);
  // FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
  const SendMessageDialog = new frappe.ui.Dialog({
    title: "Send Message",
    fields: TemplateFields,
    primary_action_label: "Send",
  
    // PRIMARY ACTION OF THE SEND MESSAGE DIALOG
    primary_action(Fields_Values) {
      // FRAPPE CALL FOR SEND WHATSAPP MESSAGE
      var data = [
        {
          docname: frm.doc.name,
          whatsapp_no: frm.doc.phone,
          name: frm.doc.name,
        },
      ];
      
      frappe.call({
        method:
          "whatsapp_integration.api.send_whatsapp_template.send_whatsapp_template",
        args: {
          doctype: frm.doctype,
          template: SelectedTemplate,
          data: data,              
          values: Fields_Values,
        },
        freeze: true,
        freeze_message: "Sending WhatsApp Message ...",
        // CALLBACK OF FRAPPE CALL FOR SEND WHATSAPP MESSAGE
        callback: function (response) {
          // IF THE MESSAGES IS SENT SUCCESSFULLY
          if (response.message) {
            // REFRESH THE MESSAGE HISTORY
            frappe.show_alert(
              {
                message: __("Successfully Sent WhatsApp Message"),
                indicator: "green",
              },
              5
            );
            GetMessageHistoryFunction(frm);
            //Get_Message_History_Function(frm);
          } // END IF THE MESSAGES IS SENT SUCCESSFULLY
        }, // END CALLBACK OF FRAPPE CALL FOR SEND WHATSAPP MESSAGE
      }); // END FRAPPE CALL FOR SEND WHATSAPP MESSAGE

      // HIDE FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
      SendMessageDialog.hide();
    }, // END PRIMARY ACTION OF THE SEND MESSAGE DIALOG
  }); // END FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE

  // SHOW FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
  SendMessageDialog.show();
}

// FUNCTION TO SELECT TEMPLATE THE MAIN FUNCTION
function SelectTemplateFunction(frm, template) {
  // console.log("SelectTemplateFunction");
  // SELECT TEMPLATE DIALOG BOX
  const SelectTemplateDialog = new frappe.ui.Dialog({
    title: "Select Template",
    fields: [
      {
        label: "Select Template",
        fieldname: "select_template",
        fieldtype: "Select",
        options: template,
      },
    ],
    primary_action_label: "Select",

    // PRIMARY ACTION OF THE DIALOG BOX
    primary_action(Templates_Values) {
      // FORMATTING FOR FIELDS OF THE SELECTED TEMPLATE
      var template_fields_name = [];
      var template_fields = [];
      var selected_template = Templates_Values.select_template;
      // console.log("Selected Template: ", selected_template);
      // console.log("doctype: ", frm.doctype);
      // console.log("doctype_id: ", frm.doc.name);
      // FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE
      frappe.call({
        method:
          "whatsapp_integration.api.get_the_template.get_the_template",
        args: {
          template: selected_template,
          doctype: frm.doctype,
          doctype_id: frm.doc.name,
        },

        // CALLBACK FUNCTION FOR FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE
        callback: function (response) {
          // CREATE ALL THE FILEDS DYNAMICALLY FOR THE DIALOG AS PER THE FIELD OF THE TEMPLATE
          template_fields_name = response.message[0];
      
          // Filter out elements that start with "column_break"
          data = response.message[1].filter(item => typeof item === 'string' && !item.includes("custom_facebook_enquiry") && !item.includes("section") && !item.includes("tab") && !item.includes("html") && !item.includes("column_break") && !item.includes("col_break") && !item.includes("naming_series") && !item.includes("disabled")   && !item.includes("blog_subscriber") && !item.includes("unsubscribed"));
      
          $.each(template_fields_name, function (index, item) {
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
              depends_on: "eval:doc.dynamic_" + item,
              mandatory_depends_on: "eval:doc.dynamic_" + item,
            });

            template_fields.push({
              label: item,
              fieldname: "data_" + item,
              fieldtype: "Data",
              depends_on: "eval: !doc.dynamic_" + item,
              mandatory_depends_on: "eval:!doc.dynamic_" + item,
            });
          });

          // FUNCTION TO SEND TEMPLATE MESSAGE
          SendTemplateMessageFunction(frm, template_fields, selected_template);
        }, // END CALLBACK FUNCTION FOR FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE
      }); // END FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE

      // HIDE SELECT TEMPLATE DIALOG BOX
      SelectTemplateDialog.hide();
    }, // END PRIMARY ACTION OF THE DIALOG BOX
  }); // END SELECT TEMPLATE DIALOG BOX

  // SHOW SELECT TEMPLATE DIALOG BOX
  SelectTemplateDialog.show();
} 

// FUNCTION TO SEND SESSION MESSAGE
function SendSessionMessageFunction(frm) {
  // console.log("SendSessionMessageFunction");
  SendMessageButton.on("click", function () {
    var InputText = inputElement.val();
    // alert(InputText)
    frappe.call({
      method:
        "whatsapp_integration.api.send_session_message.send_session_message",
      args: {
        doctype: frm.doc.doctype,
        docname: frm.doc,
        number: frm.doc.phone,
        message: InputText,
      },
      freeze: true,
      freeze_message: "Sending WhatsApp Message ...",
      // CALLBACK OF FRAPPE CALL FOR SEND WHATSAPP MESSAGE
      callback: function (response) {
        // IF THE MESSAGES IS SENT SUCCESSFULLY
        if (response.message) {
          // REFRESH THE MESSAGE HISTORY
          GetMessageHistoryFunction();
          inputElement.val("");
          inputElement.focus();
          frappe.show_alert(
            {
              message: __("Successfully Sent WhatsApp Message"),
              indicator: "green",
            },
          );
        } // END IF THE MESSAGES IS SENT SUCCESSFULLY
      },
    });
  });
}

// FUNCTION TO FORMATE THE TIME IN AM, PM FORMAT
function convertDateTimeFormatFunction(InputDateTime) {
  // console.log("convertDateTimeFormatFunction");
  // PARSE THE INPUT STRING TO CREATE A DATE OBJECT
  var dateTime = new Date(InputDateTime);
  // console.log("dt:",dateTime);
  // Get the date (Month and Day)
  var options = { month: 'short', day: 'numeric' }; // Format options for month and day
  var dateFormatted = dateTime.toLocaleDateString('en-US', options); // Format date


  // GET THE HOURS, MINUTES AND AM/PM INDICATOR
  var hours = dateTime.getHours() % 12 || 12; // Convert 24-hour to 12-hour format
  var minutes = dateTime.getMinutes();
  var ampm = dateTime.getHours() < 12 ? "AM" : "PM";

  // CREATE THE FORMATTED TIME STRING
  var formattedTime =
  dateFormatted + ", " + hours + ":" + (minutes < 10 ? "0" : "") + minutes + " " + ampm;
  return formattedTime;
}


function createWhatsAppUI(frm) {
  // Remove existing WhatsApp icon if it exists
  removeWhatsAppUI();

  let whatsappIcon = $("<div>")
    .attr("id", "whatsapp-floating-icon") // Unique ID to avoid duplicates
    .css({
      position: "fixed",
      bottom: "20px",
      right: "20px",
      "z-index": "1000",
      cursor: "pointer",
      animation: "float 2s infinite"
    })
    .html('<i class="fa fa-whatsapp" aria-hidden="true" style="font-size:48px;color:#25d366"></i>')
    .appendTo("body");

  // Add floating animation style only once
  if ($("#whatsapp-float-style").length === 0) {
    $("<style>")
      .attr("id", "whatsapp-float-style")
      .text(`
        @keyframes float {
          0% { transform: translatey(0px); }
          50% { transform: translatey(-10px); }
          100% { transform: translatey(0px); }
        }
      `)
      .appendTo("head");
  }

  // Click event to show WhatsApp UI
  whatsappIcon.on("click", function () {
    // console.log("WhatsApp Icon Clicked here");
    createWhatsAppContainer(frm);
  });
}

function removeWhatsAppUI() {
  $("#whatsapp-floating-icon").remove(); // Remove floating icon
  $(".custom-container").remove(); // Remove WhatsApp chat container
}

function createWhatsAppContainer(frm) {
  // Remove existing container before creating a new one
  $(".custom-container").remove();
 

  let container = $('<div class="custom-container">').appendTo(frm.wrapper);
  template = GetTheWhatsappTemplateFunction();
  // WhatsApp container styles
  container.css({
    width: "350px",
    height: "70%",
    backgroundColor: "#ffffff",
    position: "fixed",
    top: "50%",
    right: "80px",
    transform: "translateY(-50%)",
    borderRadius: "15px",
    boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)",
    zIndex: 9999,
    display: "none",
    overflow: "hidden",
    fontFamily: "'Roboto', sans-serif"
  });

  let headingDiv = $("<div>")
    .css({
      backgroundColor: "#128c7e",
      padding: "15px",
      display: "flex",
      borderRadius: "15px 15px 0px 0px",
      justifyContent: "space-between",
      alignItems: "center",
      color: "white"
    })
    .appendTo(container);

  let heading = $("<h3>")
    .css("color", "white")
    .css({ margin: "0" })
    .text(frm.docname.length > 20 ? frm.docname.substring(0, 20) + "..." : frm.docname)
    .appendTo(headingDiv);

  let closeButtonElement = $("<button>")
    .css({
      background: "none",
      border: "none",
      color: "white",
      fontSize: "20px",
      cursor: "pointer"
    })
    .html("&times;")
    .appendTo(headingDiv)
    .click(function () { container.hide(); });

  MessageContainer = $("<div>")
    .attr("id", "message-container")
    .css({
      overflowY: "scroll",
      backgroundColor: "#f0f0f0",
      height: "calc(100% - 120px)",
      padding: "10px"
    })
    .appendTo(container);

  let allElement = $("<div>")
    .css("padding", "10px 10px")
    .css("background-color", "#ece5dd")
    .css("display", "flex")
    .css("gap", "10px")
    .css("justify-content", "space-between")
    .css("align-items", "center")
    .css("border-radius", "0px 0px 15px 15px")
    .css("box-shadow", "0px -5px 5px 0px rgba(0,0,0,0.1)")
    .appendTo(container);

  GetMessageHistoryFunction(frm);
  // Get_Message_History_Function(frm);

  let GetTemplatesButton = $("<button>")
    .html(`<i class="fa fa-list" aria-hidden="true"></i>`)
    .attr({ id: "send_template", title: "Send Template" })
    .css({
      height: "40px",
      width: "40px",
      backgroundColor: "#128c7e",
      color: "#FFF",
      border: "none",
      borderRadius: "50%",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    });

  inputElement = $("<input>")
    .attr({ type: "text", placeholder: "Type a message..." })
    .css({
      flex: "1",
      padding: "10px",
      border: "1px solid #ddd",
      borderRadius: "20px",
      outline: "none"
    })
    .appendTo(allElement);

  SendMessageButton = $("<button>")
    .attr({ id: "send_message", title: "Send Message" })
    .css({
      height: "40px",
      width: "40px",
      backgroundColor: "#128c7e",
      color: "#FFF",
      border: "none",
      borderRadius: "50%",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    })
    .html(`<i class="fa fa-paper-plane" aria-hidden="true"></i>`)
    .appendTo(allElement)
  
    SendSessionMessageFunction(frm)

  GetTemplatesButton.appendTo(allElement);
  GetTemplatesButton.prependTo(allElement);
  GetTemplatesButton.click(function () {
    SelectTemplateFunction(frm,template);
  });

  container.show();
}


// deprecated solution
/*
// FUNCTION TO CREATE THE WHATSAPP UI
function createWhatsAppUI(frm) {
  console.log("createWhatsAppUI called");
  custom_cont = document.getElementsByClassName("custom-container");
  custom_cont = Array.from(custom_cont);

  // Loop through each element in the custom_cont array
  for (let i = 0; i < custom_cont.length; i++) {
    // Remove the current element from the DOM
    custom_cont[i].parentNode.removeChild(custom_cont[i]);
  }

  template = GetTheWhatsappTemplateFunction();

  container = $('<div class="custom-container">').appendTo(frm.wrapper);

  // CONTAINER CSS
  container.css({
    width: "350px",
    height: "70%",
    backgroundColor: "#ffffff",
    position: "fixed",
    top: "50%",
    right: "80px",
    transform: "translateY(-50%)",
    borderRadius: "15px",
    boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)",
    zIndex: 9999,
    display: "none",
    overflow: "hidden",
    fontFamily: "'Roboto', sans-serif"
  });

  let headingDiv = $("<div>")
      .css({
          "background-color": "#128c7e",
          "padding": "15px",
          "display": "flex",
          "border-radius": "15px 15px 0px 0px",
          "justify-content": "space-between",
          "align-items": "center",
          "color": "white"
      })
      .appendTo(container);

  let heading = $("<h3>")
      .css({ "margin": "0" })
      .text(frm.doc.lead_name)
      .appendTo(headingDiv);

  let closeButtonElement = $("<button>")
      .css({
          "background": "none",
          "border": "none",
          "color": "white",
          "font-size": "20px",
          "cursor": "pointer"
      })
      .html("&times;")
      .appendTo(headingDiv)
      .click(function () { container.hide(); });

  MessageContainer = $("<div>")
      .attr("id", "message-container")
      .css({
          "overflow-y": "scroll",
          "background-color": "#f0f0f0",
          "height": "calc(100% - 120px)",
          "padding": "10px"
      })
      .appendTo(container);

  $("<style>")
      .text("#message-container::-webkit-scrollbar { width: 6px; }" +
            "#message-container::-webkit-scrollbar-thumb { background-color: #aeaeae; border-radius: 10px; }" +
            "#message-container::-webkit-scrollbar-track { background-color: transparent; }")
      .appendTo("head");

 allElement = $("<div>")
      .css({
          "padding": "10px",
          "background-color": "#ffffff",
          "display": "flex",
          "gap": "10px",
          "justify-content": "space-between",
          "align-items": "center",
          "border-radius": "0px 0px 15px 15px",
          "box-shadow": "0px -5px 5px 0px rgba(0,0,0,0.1)"
      })
      .appendTo(container);

 let GetTemplatesButton = $("<button>")
      .html(`<i class="fa fa-list" aria-hidden="true"></i>`)
      .attr({ "id": "send_template", "title": "Send Template" })
      .css({
          "height": "40px",
          "width": "40px",
          "backgroundColor": "#128c7e",
          "color": "#FFF",
          "border": "none",
          "borderRadius": "50%",
          "cursor": "pointer",
          "display": "flex",
          "align-items": "center",
          "justify-content": "center"
      })

  let inputElement = $("<input>")
      .attr({ "type": "text", "placeholder": "Type a message..." })
      .css({
          "flex": "1",
          "padding": "10px",
          "border": "1px solid #ddd",
          "borderRadius": "20px",
          "outline": "none"
      })
      .appendTo(allElement);

  let SendMessageButton = $("<button>")
      .attr({ "id": "send_message", "title": "Send Message" })
      .css({
          "height": "40px",
          "width": "40px",
          "backgroundColor": "#128c7e",
          "color": "#FFF",
          "border": "none",
          "borderRadius": "50%",
          "cursor": "pointer",
          "display": "flex",
          "align-items": "center",
          "justify-content": "center"
      })
      .html(`<i class="fa fa-paper-plane" aria-hidden="true"></i>`)
      .appendTo(allElement)
      .click(SendSessionMessageFunction);
  
  showButtonClicked = true;
  whatsappIcon = $('<div>')
    .css({
      "position": "fixed",
      "bottom": "20px",
      "right": "20px",
      "z-index": "1000",
      "cursor": "pointer",
      "animation": "float 2s infinite"
    })
    .html('<i class="fa fa-whatsapp" aria-hidden="true" style="font-size:48px;color:#25d366"></i>')
    .appendTo('body');

  $("<style>")
    .text(`
      @keyframes float {
        0% {
          transform: translatey(0px);
        }
        50% {
          transform: translatey(-10px);
        }
        100% {
          transform: translatey(0px);
        }
      }
    `)
    .appendTo("head");

  whatsappIcon.on('click', function () {
      console.log("Whatsapp Icon Clicked");
      container.empty();
      headingDiv.appendTo(container);
      MessageContainer.appendTo(container).empty();
      allElement.appendTo(container);
      GetMessageHistoryFunction(frm);
      closeButtonElement.on("click", function () { container.hide();});
      if (showButtonClicked) { container.show(); showButtonClicked = true; }
      GetTemplatesButton.appendTo(allElement);
      GetTemplatesButton.prependTo(allElement);
      GetTemplatesButton.click(function () {
        SelectTemplateFunction(template);
      });
      
  });
}
*/


// Whatsapp Button Integration Like Lead
/*
function createWhatsAppUI(frm) {
  console.log("createWhatsAppUI called");

  custom_cont = document.getElementsByClassName("custom-container");
  custom_cont = Array.from(custom_cont);

  // Loop through each element in the custom_cont array
  for (let i = 0; i < custom_cont.length; i++) {
    // Remove the current element from the DOM
    custom_cont[i].parentNode.removeChild(custom_cont[i]);
  }

  container = $('<div class="custom-container">').appendTo(frm.wrapper);

  // CONTAINER CSS
  container.css({
    width: "350px",
    height: "70%",
    backgroundColor: "#ece5dd",
    position: "fixed",
    top: "50%",
    right: "80px",
    transform: "translateY(-50%)",
    borderRadius: "15px",
    boxShadow: "0 0 5px rgba(0, 0, 0, 0.4)",
    zIndex: 9999,
    display: "none",
  });

  let headingDiv = $("<div>")
      .css({
          "background-color": "#000000",
          "padding": "15px",
          "display": "flex",
          "border-radius": "15px 15px 0px 0px",
          "justify-content": "space-between"
      })
      .appendTo(container);

  let heading = $("<h3>")
      .css({ "color": "white", "margin-bottom": "0px", "background-color": "#128c7e" })
      .text(frm.doc.lead_name)
      .appendTo(headingDiv);

  let closeButtonElement = $("<button>")
      .css({ "padding": "0" })
      .appendTo(headingDiv);

  let closeIconElement = $("<div>")
      .html(`<svg class="m-auto" width="20" height="20" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">`)
      .appendTo(closeButtonElement);

  MessageContainer = $("<div>")
      .attr("id", "message-container")
      .css({ "overflow-y": "scroll", "background-color": "#ece5dd", "height": "85%" })
      .appendTo(container);

  $("<style>")
      .text("#message-container::-webkit-scrollbar { width: 6px; }" +
            "#message-container::-webkit-scrollbar-thumb { background-color: #aeaeae; border-radius: 10px; }" +
            "#message-container::-webkit-scrollbar-track { background-color: transparent; }")
      .appendTo("head");

  let allElement = $("<div>")
      .css({
          "padding": "10px 10px",
          "background-color": "#ece5dd",
          "display": "flex",
          "gap": "10px",
          "justify-content": "space-between",
          "align-items": "center",
          "border-radius": "0px 0px 15px 15px",
          "box-shadow": "0px -5px 5px 0px rgba(0,0,0,0.1)"
      })
      .appendTo(container);

  let GetTemplatesButton = $("<button>")
      .html(`<svg width="25" height="22" viewBox="0 0 25 22" fill="none" xmlns="http://www.w3.org/2000/svg">`)
      .attr({ "id": "send_template", "title": "Send Template" })
      .css({ "height": "40px", "width": "40px", "backgroundColor": "#128c7e", "color": "#FFF", "borderRadius": "99999px", "cursor": "pointer" });

  let inputElement = $("<input>")
      .attr({ "type": "text", "placeholder": "Type a message..." })
      .appendTo(allElement);

  let SendMessageButton = $("<button>")
      .attr({ "id": "send_message", "title": "Send Message" })
      .prepend($("<i>").addClass("fa fa-paper-plane"))
      .appendTo(allElement);

  SendSessionMessageFunction();

  let showButtonClicked = true;
  let currentUserRoles = frappe.user_roles;
  let isAdmin = currentUserRoles.includes("Administrator");
  let hasWhatsAppManagerRole = currentUserRoles.includes("WhatsApp Manager");

  frm.add_custom_button('<i class="fa fa-whatsapp" aria-hidden="true" style="font-size:24px;color:#25d366"></i>',
    function () {
      container.empty();
      headingDiv.appendTo(container);
      MessageContainer.appendTo(container).empty();
      allElement.appendTo(container);
      GetMessageHistoryFunction(frm);
      closeButtonElement.on("click", function () { container.hide(); });
      if (showButtonClicked) { container.show(); showButtonClicked = true; }
      GetTemplatesButton.appendTo(allElement).click(SelectTemplateFunction);
      SendMessageButton.appendTo(allElement);
    }
  );
}
*/


frappe.provide("whatsapp_common");

// Attach functions to the namespace
whatsapp_common.createWhatsAppUI = createWhatsAppUI;
whatsapp_common.GetTheWhatsappTemplateFunction = GetTheWhatsappTemplateFunction;
whatsapp_common.DisplayMessageFunction = DisplayMessageFunction;
whatsapp_common.GetMessageHistoryFunction = GetMessageHistoryFunction;
whatsapp_common.SendTemplateMessageFunction = SendTemplateMessageFunction;
whatsapp_common.SelectTemplateFunction = SelectTemplateFunction;
whatsapp_common.SendSessionMessageFunction = SendSessionMessageFunction;
whatsapp_common.convertDateTimeFormatFunction = convertDateTimeFormatFunction;
