frappe.ui.form.on("Sales Order", {
    refresh: function (frm) {
      
      let custom_cont = document.getElementsByClassName("custom-container");
      custom_cont = Array.from(custom_cont);
  
      // Loop through each element in the custom_cont array
      for (let i = 0; i < custom_cont.length; i++) {
        // Remove the current element from the DOM
        custom_cont[i].parentNode.removeChild(custom_cont[i]);
      }
  
      // FUNCTION TO GET THE WHATSAPP TEMPLATE DATA
      function GetTheWhatsappTemplateFunction() {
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
      } // END FUNCTION TO GET THE WHATSAPP TEMPLATE DATA
  
      // FUNCTION TO DISPLAY MESSAGES
      function DisplayMessageFunction(MessageText, MessageTime) {
        // IF THE MESSAGE TIME IS NOT GIVEN IT WILL TAKE CURRENT TIME
        if (!MessageTime) {
          MessageTime = frappe.datetime.now_datetime();
        }
        // MESSAGE CONTAINER DIV
        var MessageDiv = $("<div>")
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
        var MessageTime = $("<p>")
          .css("margin-bottom", "-10px")
          .css("text-align", "end")
          .css("font-size", "10px")
          .css("color", "#4C4C4C")
          .text(convertDateTimeFormatFunction(MessageTime))
          .appendTo(MessageDiv);
  
        // IT WILL SCROLL DOWN DIV TO THE LATEST MESSAGE
        MessageContainer.scrollTop(MessageContainer.prop("scrollHeight"));
      } //END FUNCTION TO DISPLAY MESSAGES
  
      // FUNCTION TO GET MESSAGE HISTORY
      function GetMessageHistoryFunction() {
        // FRAPPE CALL FOR GET THE MESSAGE HISTORY
        frappe.call({
          method:
            "whatsapp_integration.api.get_message_history.get_message_history",
          args: {
            doctype: "Sales Order",
            docname: frm.doc.name,
            number: frm.doc.custom_whatsapp_number.slice(4,),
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
  
      // FUNCTION TO SEND TEMPLATE MESSAGE
      function SendTemplateMessageFunction(TemplateFields, SelectedTemplate) {
      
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
                whatsapp_no: frm.doc.custom_whatsapp_number.slice(4,),
                name: frm.doc.name,
              },
            ];
           
            frappe.call({
              method:
                "whatsapp_integration.api.send_whatsapp_template.send_whatsapp_template",
              args: {
                doctype: "Sales Order",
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
                  GetMessageHistoryFunction();
                } // END IF THE MESSAGES IS SENT SUCCESSFULLY
              }, // END CALLBACK OF FRAPPE CALL FOR SEND WHATSAPP MESSAGE
            }); // END FRAPPE CALL FOR SEND WHATSAPP MESSAGE
  
            // HIDE FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
            SendMessageDialog.hide();
          }, // END PRIMARY ACTION OF THE SEND MESSAGE DIALOG
        }); // END FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
  
        // SHOW FINAL DIALOG FOR SENDING THE MESSAGES WITH ALL THE FIELDS FROM THE SELCTED TEMPLATE
        SendMessageDialog.show();
      } // END FUNCTION TO SEND TEMPLATE MESSAGE
  
      // FUNCTION TO SELECT TEMPLATE THE MAIN FUNCTION
      function SelectTemplateFunction() {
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
                SendTemplateMessageFunction(template_fields, selected_template);
              }, // END CALLBACK FUNCTION FOR FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE
            }); // END FRAPPE CALL FOR GET FIELDS OF THE SELECTED TEMPLATE
  
            // HIDE SELECT TEMPLATE DIALOG BOX
            SelectTemplateDialog.hide();
          }, // END PRIMARY ACTION OF THE DIALOG BOX
        }); // END SELECT TEMPLATE DIALOG BOX
  
        // SHOW SELECT TEMPLATE DIALOG BOX
        SelectTemplateDialog.show();
      } // END FUNCTION TO SELECT TEMPLATE THE MAIN FUNCTION
  
      // FUNCTION TO SEND SESSION MESSAGE
      function SendSessionMessageFunction() {
        SendMessageButton.on("click", function () {
          var InputText = inputElement.val();
          // alert(InputText)
          frappe.call({
            method:
              "whatsapp_integration.api.send_session_message.send_session_message",
            args: {
              doctype: "Sales Order",
              docname: frm.doc.name,
              number: frm.doc.custom_whatsapp_number.slice(4,),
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
      } // END FUNCTION TO SEND SESSION MESSAGE
  
      // FUNCTION TO FORMATE THE TIME IN AM, PM FORMAT
      function convertDateTimeFormatFunction(InputDateTime) {
        // PARSE THE INPUT STRING TO CREATE A DATE OBJECT
        var dateTime = new Date(InputDateTime);
  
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
      } // END FUNCTION TO FORMATE THE TIME IN AM, PM FORMAT
  
      // GET TEMPLATE FROM FUNCTION TO GET THE TEMPLATE DATA
      var template = GetTheWhatsappTemplateFunction();
  
      // DEFINE CONTAINER FOR THE WHATSAPP CHAT UI
      var container = $('<div class="custom-container">').appendTo(frm.wrapper);
  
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
  
      // HEADING CSS
      var headingDiv = $("<div>")
        .css("background-color", "#128c7e")
        .css("padding", "15px")
        .css("display", "flex")
        .css("border-radius", "15px 15px 0px 0px")
        .css("justify-content", "space-between")
  
        .appendTo(container);
  
      // HEADING TEXT LEAD NAME
      var heading = $("<h3>")
        .css("color", "white")
        .css("margin-bottom", "0px")
        .css("background-color", "#128c7e")
        .text(frm.doc.customer_name)
        .appendTo(headingDiv);
  
      // CLOSE BUTTON CSS
      var closeButtonElement = $("<button>")
        .css("padding", "0")
        .appendTo(headingDiv);
  
      // CLOSE ICON CSS
      var closeIconElement = $("<div>")
        .html(`<svg class="m-auto" width="20" height="20" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M28 2.83L25.17 0L14 11.17L2.83 0L0 2.83L11.17 14L0 25.17L2.83 28L14 16.83L25.17 28L28 25.17L16.83 14L28 2.83Z" fill="white"/>
              </svg>
              `);
  
      // CREATE CLOSE BUTTON
      closeButtonElement.prepend(closeIconElement);
  
      // CLOSE BUTTON CSS
      closeButtonElement.css({
        float: "right",
        backgroundColor: "#128c7e",
        color: "#FFF",
        border: "none",
        borderRadius: "4px",
        fontWeight: "bold",
        cursor: "pointer",
      });
  
      // MESSAGE SECTION DIV
      var MessageContainer = $("<div>")
        .attr("id", "message-container")
        .css("overflow-y", "scroll")
        .css("background-color", "#ece5dd")
        .css("height", "85%")
        .appendTo(container);
  
      var scrollbarStyle = $("<style>")
        .text(
          "#message-container::-webkit-scrollbar {" +
            "width: 6px;" +
            "}" +
            "#message-container::-webkit-scrollbar-thumb {" +
            "background-color: #aeaeae;" + // Customize scrollbar color
            "border-radius: 10px;" +
            "}" +
            "#message-container::-webkit-scrollbar-track {" +
            "background-color: transparent;" + // Customize track color
            "}"
        )
        .appendTo("head");
  
      var statusElement;
      var expiredMessageAdded = false;
  
      // MAIN CONTAINER ELEMENT OF MESSAGES
      var allElement = $("<div>")
        .css("padding", "10px 10px")
        .css("background-color", "#ece5dd")
        .css("display", "flex")
        .css("gap", "10px")
        .css("justify-content", "space-between")
        .css("align-items", "center")
        .css("border-radius", "0px 0px 15px 15px")
        .css("box-shadow", "0px -5px 5px 0px rgba(0,0,0,0.1)")
        .appendTo(container);
  
      // GET TEMPLATES BUTTON
      var GetTemplatesButton = $("<button>")
        .html(`<svg width="25" height="22" viewBox="0 0 25 22" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M6.58649 0.0130548C6.66513 0.0127112 6.66513 0.0127112 6.74535 0.0123607C6.92104 0.0117205 7.09673 0.0118034 7.27242 0.0118869C7.39838 0.0115844 7.52434 0.0112403 7.6503 0.0108578C7.95697 0.0100188 8.26364 0.00974006 8.57032 0.00968365C8.81969 0.00963556 9.06906 0.00942757 9.31844 0.00910725C10.0259 0.00821699 10.7334 0.00775034 11.4409 0.0078262C11.4791 0.00783024 11.5172 0.00783428 11.5565 0.00783844C11.5946 0.00784257 11.6328 0.00784671 11.6721 0.00785097C12.2905 0.00789205 12.9088 0.00692479 13.5272 0.00549886C14.1626 0.00404525 14.798 0.00334825 15.4334 0.00343554C15.7899 0.00346906 16.1464 0.00319311 16.503 0.00210307C16.8384 0.0010842 17.1738 0.00111652 17.5092 0.00185197C17.6321 0.00195767 17.7551 0.00171913 17.8781 0.00110774C18.0462 0.000326018 18.2143 0.000797501 18.3825 0.001576C18.4551 0.000795878 18.4551 0.000795878 18.5292 0C18.9254 0.0040405 19.2413 0.111244 19.5728 0.336232C20.072 0.877851 20.1114 1.43185 20.1026 2.14994C20.1021 2.21873 20.1017 2.28752 20.1013 2.35631C20.1001 2.52346 20.0985 2.69059 20.0965 2.85772C20.1798 2.85722 20.1798 2.85722 20.2647 2.8567C20.788 2.85363 21.3112 2.85136 21.8345 2.84987C22.1035 2.84908 22.3725 2.848 22.6415 2.84628C22.9011 2.84463 23.1608 2.84373 23.4204 2.84334C23.5194 2.84306 23.6184 2.84251 23.7175 2.84169C23.8562 2.84059 23.995 2.84044 24.1338 2.84051C24.1746 2.83996 24.2155 2.83942 24.2576 2.83885C24.4975 2.84017 24.6637 2.86933 24.8707 3.00939C24.9909 3.19655 24.9821 3.33915 24.9815 3.5557C24.9817 3.59633 24.982 3.63695 24.9822 3.6788C24.983 3.81538 24.983 3.95195 24.983 4.08853C24.9834 4.18626 24.9838 4.284 24.9843 4.38173C24.9853 4.64757 24.9858 4.91341 24.986 5.17925C24.9862 5.34524 24.9865 5.51124 24.9868 5.67724C24.988 6.25609 24.9887 6.83495 24.9888 7.41381C24.989 7.9538 24.9905 8.49377 24.9925 9.03375C24.9942 9.49702 24.995 9.96029 24.995 10.4236C24.995 10.7004 24.9955 10.9772 24.9968 11.2541C24.9981 11.5144 24.9982 11.7748 24.9974 12.0351C24.9973 12.1307 24.9977 12.2263 24.9985 12.3219C24.9994 12.4524 24.9989 12.5827 24.9981 12.7132C24.9987 12.7511 24.9993 12.789 25 12.828C24.9969 13.0285 24.9747 13.1122 24.8505 13.2693C24.6355 13.447 24.4659 13.4309 24.2001 13.4297C24.1559 13.4297 24.1117 13.4297 24.0662 13.4297C23.9196 13.4297 23.7731 13.4293 23.6265 13.4289C23.5251 13.4288 23.4236 13.4288 23.3222 13.4287C23.0549 13.4285 22.7875 13.428 22.5202 13.4275C22.1996 13.4268 21.8791 13.4266 21.5585 13.4263C21.0712 13.4258 20.5838 13.4249 20.0965 13.424C20.0965 14.108 20.0965 14.792 20.0965 15.4968C20.5556 15.4908 20.5556 15.4908 21.0146 15.4831C21.5542 15.4796 21.9668 15.5377 22.3873 15.9032C22.6952 16.2203 22.8335 16.5934 22.8406 17.0399C22.8408 17.1015 22.8408 17.1015 22.841 17.1644C22.8413 17.2076 22.8416 17.2509 22.842 17.2954C22.8424 17.3867 22.8427 17.478 22.8427 17.5692C22.8429 17.7075 22.8446 17.8457 22.8465 17.9839C22.8502 18.569 22.8254 19.0663 22.42 19.5144C21.9399 19.9645 21.4183 19.96 20.8029 19.9521C20.7343 19.9515 20.6656 19.9511 20.597 19.9507C20.4302 19.9495 20.2633 19.9478 20.0965 19.9457C20.0973 19.9934 20.0981 20.0411 20.0988 20.0902C20.1013 20.2678 20.1032 20.4454 20.1046 20.623C20.1053 20.6998 20.1063 20.7765 20.1075 20.8533C20.1093 20.9638 20.1102 21.0744 20.1108 21.185C20.1116 21.2514 20.1123 21.3179 20.1131 21.3863C20.0914 21.6178 20.0287 21.7444 19.8615 21.8979C19.74 21.9783 19.6767 21.9871 19.534 21.9876C19.4677 21.9883 19.4677 21.9883 19.4001 21.9891C19.352 21.9889 19.3039 21.9886 19.2543 21.9884C19.1779 21.9889 19.1779 21.9889 19.0999 21.9895C18.9313 21.9904 18.7627 21.9902 18.5941 21.9899C18.477 21.9901 18.3599 21.9904 18.2428 21.9907C17.9973 21.9912 17.7518 21.991 17.5063 21.9905C17.1916 21.99 16.8768 21.991 16.5621 21.9925C16.3202 21.9934 16.0784 21.9934 15.8365 21.9931C15.7205 21.9931 15.6044 21.9934 15.4884 21.994C15.3261 21.9948 15.164 21.9942 15.0017 21.9934C14.9537 21.9938 14.9057 21.9943 14.8562 21.9948C14.6449 21.9925 14.5268 21.9889 14.3437 21.8716C14.1971 21.7049 14.1881 21.5887 14.1913 21.3631C14.2068 21.2128 14.2562 21.1232 14.3481 21.0074C14.4826 20.9234 14.5821 20.8937 14.7384 20.8941C14.7767 20.894 14.8151 20.8939 14.8547 20.8937C14.8963 20.8941 14.938 20.8945 14.9809 20.8948C15.0252 20.8948 15.0694 20.8948 15.1149 20.8948C15.261 20.8949 15.407 20.8956 15.553 20.8964C15.6543 20.8966 15.7556 20.8968 15.8569 20.8969C16.1234 20.8973 16.39 20.8982 16.6565 20.8994C16.9285 20.9004 17.2005 20.9009 17.4725 20.9014C18.0062 20.9025 18.5398 20.9042 19.0735 20.9063C19.0735 20.5893 19.0735 20.2723 19.0735 19.9457C18.9595 19.9465 18.8454 19.9473 18.7279 19.9481C18.3497 19.9507 17.9716 19.9523 17.5934 19.9536C17.3642 19.9544 17.1351 19.9555 16.906 19.9572C16.6845 19.9588 16.4631 19.9597 16.2417 19.9601C16.1575 19.9604 16.0734 19.9609 15.9892 19.9618C15.3944 19.9674 14.8751 19.9581 14.3991 19.5464C14.0447 19.1688 13.9511 18.7991 13.9467 18.288C13.9463 18.2446 13.9459 18.2012 13.9455 18.1565C13.9449 18.0647 13.9443 17.9728 13.944 17.8809C13.9434 17.7877 13.9424 17.6944 13.941 17.6012C13.9226 16.4136 13.9226 16.4136 14.3595 15.9281C14.7207 15.603 15.1449 15.4804 15.6169 15.4853C15.6545 15.4853 15.6921 15.4853 15.7308 15.4853C15.8539 15.4853 15.977 15.4861 16.1001 15.4869C16.1859 15.4871 16.2717 15.4872 16.3575 15.4873C16.5825 15.4877 16.8074 15.4887 17.0324 15.4898C17.3028 15.4911 17.5732 15.4915 17.8435 15.4921C18.2535 15.4931 18.6635 15.495 19.0735 15.4968C19.0735 14.8128 19.0735 14.1287 19.0735 13.424C18.8655 13.425 18.6574 13.4261 18.4431 13.4272C17.7563 13.4305 17.0696 13.4328 16.3828 13.4345C15.9663 13.4355 15.5499 13.4369 15.1334 13.4392C14.7704 13.4413 14.4074 13.4426 14.0444 13.443C13.8522 13.4433 13.6601 13.4439 13.4679 13.4454C13.2869 13.4467 13.1059 13.4472 12.925 13.4469C12.827 13.4469 12.7291 13.448 12.6312 13.4491C12.0786 13.4465 12.0786 13.4465 11.8636 13.2218C11.7566 13.0093 11.7522 12.8086 11.7534 12.574C11.7532 12.5346 11.753 12.4952 11.7529 12.4545C11.7524 12.3226 11.7525 12.1906 11.7527 12.0587C11.7525 11.964 11.7523 11.8693 11.752 11.7746C11.7513 11.5176 11.7513 11.2605 11.7514 11.0035C11.7515 10.7889 11.7512 10.5743 11.751 10.3597C11.7505 9.85344 11.7504 9.34721 11.7507 8.84098C11.751 8.31868 11.7504 7.7964 11.7494 7.2741C11.7485 6.82568 11.7482 6.37726 11.7484 5.92884C11.7485 5.66102 11.7484 5.3932 11.7477 5.12537C11.7471 4.87353 11.7472 4.6217 11.7478 4.36986C11.7479 4.27745 11.7478 4.18505 11.7474 4.09264C11.7469 3.96645 11.7473 3.84029 11.7479 3.7141C11.7475 3.67758 11.7472 3.64106 11.7468 3.60344C11.7492 3.36848 11.7866 3.20562 11.9123 3.00939C12.0894 2.8622 12.224 2.83887 12.4478 2.83949C12.5063 2.83928 12.5648 2.83907 12.6252 2.83885C12.689 2.8394 12.7528 2.83994 12.8185 2.84051C12.8867 2.84055 12.9549 2.84053 13.0231 2.84044C13.2079 2.8404 13.3926 2.84129 13.5774 2.84235C13.7706 2.8433 13.9639 2.84338 14.1571 2.84356C14.5229 2.84404 14.8886 2.84528 15.2544 2.8468C15.6709 2.8485 16.0873 2.84933 16.5038 2.85009C17.3604 2.85168 18.2169 2.85434 19.0735 2.85772C19.0695 2.64493 19.064 2.4322 19.0583 2.21945C19.0572 2.1593 19.0561 2.09915 19.0549 2.03717C19.0485 1.61527 19.0485 1.61527 18.8786 1.23992C18.7265 1.13469 18.6931 1.12612 18.5204 1.12566C18.455 1.12513 18.455 1.12513 18.3883 1.12458C18.3404 1.1247 18.2925 1.12483 18.2431 1.12495C18.1922 1.12469 18.1413 1.12442 18.0889 1.12415C17.9176 1.12339 17.7463 1.12336 17.5749 1.12332C17.4524 1.12294 17.3299 1.12251 17.2074 1.12205C16.8741 1.12094 16.5407 1.12049 16.2074 1.12024C15.9993 1.12007 15.7912 1.11974 15.5831 1.11938C15.007 1.11839 14.431 1.11756 13.855 1.11741C13.8181 1.1174 13.7812 1.11739 13.7432 1.11738C13.6685 1.11736 13.5937 1.11735 13.519 1.11733C13.4633 1.11731 13.4633 1.11731 13.4065 1.1173C13.3508 1.11729 13.3508 1.11729 13.294 1.11727C12.6918 1.11709 12.0897 1.11573 11.4875 1.11384C10.8695 1.11191 10.2514 1.11093 9.63338 1.11092C9.2863 1.11089 8.93922 1.11046 8.59214 1.109C8.26578 1.10763 7.93944 1.10756 7.61307 1.10837C7.49313 1.10846 7.3732 1.10812 7.25327 1.10732C7.08982 1.10629 6.92644 1.10681 6.763 1.10773C6.71528 1.10707 6.66757 1.1064 6.6184 1.10571C6.39439 1.1086 6.29387 1.11297 6.11113 1.25767C5.993 1.42692 5.96295 1.54973 5.96123 1.75343C5.96075 1.79618 5.96028 1.83893 5.95978 1.88297C5.9595 1.9297 5.95922 1.97643 5.95893 2.02457C5.95845 2.0739 5.95797 2.12324 5.95747 2.17406C5.95593 2.33737 5.95473 2.50068 5.95352 2.66399C5.95252 2.77712 5.9515 2.89026 5.95046 3.00339C5.94776 3.30135 5.94536 3.59931 5.94301 3.89727C5.94056 4.20124 5.93785 4.50521 5.93516 4.80918C5.92992 5.40574 5.92498 6.00231 5.92022 6.59889C5.97766 6.59844 6.0351 6.59799 6.09428 6.59753C6.63547 6.59343 7.17665 6.5904 7.71785 6.58841C7.99609 6.58735 8.27432 6.58592 8.55255 6.58363C8.82104 6.58144 9.08952 6.58022 9.35801 6.5797C9.46047 6.57933 9.56293 6.5786 9.66538 6.57751C9.80885 6.57604 9.95226 6.57584 10.0957 6.57593C10.1381 6.5752 10.1805 6.57448 10.2242 6.57373C10.4233 6.57514 10.523 6.58235 10.6952 6.69512C10.871 6.88809 10.8477 7.06284 10.8477 7.31574C10.8479 7.359 10.848 7.40226 10.8482 7.44684C10.8488 7.59265 10.849 7.73847 10.8491 7.88428C10.8494 7.98849 10.8498 8.09269 10.8501 8.19689C10.851 8.48059 10.8515 8.76429 10.8519 9.048C10.8521 9.22511 10.8524 9.40223 10.8527 9.57934C10.8537 10.1331 10.8544 10.6869 10.8548 11.2407C10.8552 11.8806 10.8565 12.5206 10.8585 13.1605C10.8599 13.6547 10.8607 14.1489 10.8608 14.6431C10.8609 14.9385 10.8614 15.2338 10.8626 15.5292C10.8637 15.807 10.864 16.0848 10.8634 16.3627C10.8634 16.4647 10.8637 16.5667 10.8644 16.6688C10.8653 16.808 10.8649 16.9471 10.8643 17.0863C10.8648 17.1268 10.8653 17.1673 10.8659 17.209C10.8638 17.3972 10.8474 17.5076 10.7498 17.6684C10.5114 17.9052 10.2234 17.8872 9.91323 17.8844C9.84831 17.8844 9.84831 17.8844 9.78207 17.8845C9.63973 17.8844 9.4974 17.8836 9.35507 17.8828C9.25609 17.8826 9.15712 17.8825 9.05814 17.8824C8.79818 17.882 8.53822 17.881 8.27826 17.8799C7.96606 17.8787 7.65385 17.8782 7.34165 17.8776C6.86784 17.8766 6.39404 17.8747 5.92022 17.8729C5.92022 18.8739 5.92022 19.875 5.92022 20.9063C6.24445 20.9045 6.56867 20.9028 6.90272 20.901C7.10808 20.9002 7.31344 20.8995 7.5188 20.8989C7.84479 20.898 8.17077 20.8969 8.49675 20.8949C8.75955 20.8932 9.02235 20.8923 9.28515 20.8919C9.38543 20.8916 9.48572 20.8911 9.58599 20.8903C9.72642 20.8892 9.86682 20.889 10.0072 20.8891C10.0695 20.8883 10.0695 20.8883 10.133 20.8874C10.361 20.8887 10.5082 20.9059 10.6944 21.058C10.8084 21.2101 10.8119 21.3753 10.8078 21.5651C10.7825 21.7224 10.7048 21.8088 10.5969 21.9174C10.4834 21.9763 10.4165 21.9748 10.29 21.9758C10.246 21.9762 10.2021 21.9766 10.1567 21.9771C10.0842 21.9774 10.0842 21.9774 10.0101 21.9777C9.95925 21.9782 9.90839 21.9786 9.85599 21.979C9.68711 21.9802 9.51824 21.9811 9.34936 21.9818C9.29177 21.9821 9.23417 21.9823 9.17484 21.9826C8.87001 21.984 8.56517 21.985 8.26034 21.9857C7.94526 21.9865 7.6302 21.9888 7.31513 21.9914C7.07307 21.9931 6.83101 21.9937 6.58894 21.9939C6.47279 21.9943 6.35664 21.995 6.2405 21.9963C6.07791 21.9979 5.9154 21.9979 5.75281 21.9975C5.70481 21.9983 5.65682 21.9991 5.60737 22C5.39065 21.998 5.23692 21.9919 5.06293 21.8492C4.88005 21.6398 4.8912 21.4812 4.89166 21.2075C4.89165 21.1715 4.89164 21.1355 4.89164 21.0984C4.89167 20.9794 4.89205 20.8604 4.89243 20.7414C4.89252 20.6589 4.89259 20.5764 4.89264 20.4938C4.89283 20.2766 4.8933 20.0595 4.89384 19.8423C4.89434 19.6207 4.89456 19.399 4.89481 19.1774C4.89533 18.7426 4.89616 18.3078 4.89719 17.8729C4.84241 17.8733 4.78763 17.8736 4.73118 17.874C4.2144 17.877 3.69762 17.8793 3.18083 17.8808C2.91515 17.8816 2.64949 17.8827 2.38382 17.8844C2.12733 17.886 1.87085 17.8869 1.61436 17.8873C1.51661 17.8876 1.41886 17.8881 1.3211 17.889C1.18397 17.8901 1.04685 17.8902 0.909711 17.8901C0.849371 17.891 0.849371 17.891 0.787811 17.8918C0.53053 17.8904 0.350221 17.8499 0.123039 17.7213C-0.00106435 17.5281 0.0117535 17.372 0.0125796 17.1481C0.0123589 17.1046 0.012138 17.0611 0.0119106 17.0162C0.011292 16.8699 0.0113739 16.7235 0.0114542 16.5772C0.0111628 16.4724 0.0108313 16.3677 0.0104626 16.263C0.00960018 15.9782 0.00937322 15.6933 0.00931113 15.4085C0.00921874 15.1709 0.00886054 14.9333 0.00851501 14.6957C0.00772106 14.1353 0.00748392 13.5749 0.00755312 13.0144C0.00761167 12.4359 0.00658364 11.8573 0.00504508 11.2787C0.00377213 10.7824 0.00324852 10.2861 0.00331086 9.78971C0.00333573 9.4931 0.00305571 9.19649 0.00202636 8.89987C0.00108482 8.62093 0.0010746 8.34201 0.00178477 8.06307C0.00188688 7.96061 0.001655 7.85816 0.00106744 7.75571C0.000317909 7.61598 0.00076596 7.47631 0.00151865 7.33658C0.00101751 7.29591 0.000516332 7.25524 0 7.21335C0.002269 7.0231 0.0185534 6.91365 0.118455 6.75185C0.310402 6.55917 0.495822 6.59206 0.749328 6.59315C0.794006 6.59314 0.838685 6.59313 0.884717 6.59313C1.03286 6.59316 1.181 6.59355 1.32914 6.59395C1.43167 6.59404 1.5342 6.59412 1.63672 6.59417C1.90694 6.59436 2.17716 6.59486 2.44738 6.59542C2.72297 6.59593 2.99856 6.59616 3.27415 6.59642C3.81517 6.59696 4.35618 6.59782 4.89719 6.59889C4.8967 6.50272 4.8967 6.50272 4.89621 6.4046C4.89324 5.79915 4.89105 5.1937 4.88962 4.58824C4.88886 4.277 4.88782 3.96577 4.88616 3.65453C4.88457 3.35393 4.8837 3.05335 4.88332 2.75275C4.88305 2.6383 4.88253 2.52386 4.88174 2.40942C4.88067 2.2486 4.88053 2.08782 4.8806 1.927C4.88007 1.88013 4.87955 1.83325 4.87901 1.78496C4.88129 1.27825 5.00824 0.815643 5.33563 0.431025C5.72771 0.0904919 6.08645 0.0114523 6.58649 0.0130548ZM12.8379 3.91941C12.8379 5.10394 12.8379 6.28847 12.8379 7.5089C12.9504 7.4088 13.0629 7.3087 13.1789 7.20556C13.8684 6.6442 14.5147 6.53716 15.3711 6.59889C16.0013 6.71462 16.4708 7.11128 16.9024 7.57762C17.0379 7.72226 17.1804 7.85285 17.3281 7.98365C17.4484 8.09358 17.5593 8.212 17.6716 8.33064C17.7614 8.42219 17.8545 8.50755 17.95 8.5927C18.1219 8.74635 18.2809 8.90982 18.44 9.07753C18.566 9.20624 18.6991 9.32489 18.8331 9.44445C18.9548 9.55645 19.0677 9.67619 19.1816 9.79657C19.2724 9.88921 19.3667 9.97572 19.4632 10.062C19.5902 10.1755 19.7111 10.2918 19.8286 10.4159C19.945 10.5389 20.0649 10.6542 20.1909 10.7666C20.3628 10.9203 20.5218 11.0837 20.6809 11.2514C20.8069 11.3801 20.9399 11.4987 21.0739 11.6182C21.1933 11.7281 21.3046 11.8449 21.4151 11.9644C22.2551 12.808 22.0737 12.3623 23.9451 12.3623C23.9451 9.57614 23.9451 6.78999 23.9451 3.91941C20.2797 3.91941 16.6143 3.91941 12.8379 3.91941ZM13.601 8.239C13.3518 8.49008 13.0939 8.73151 12.8379 8.97503C12.8379 10.0928 12.8379 11.2106 12.8379 12.3623C15.2975 12.3623 17.7572 12.3623 20.2914 12.3623C19.998 12.0071 19.7046 11.6934 19.3643 11.3891C19.2718 11.3038 19.1846 11.2153 19.0978 11.1237C18.9814 11.0006 18.8616 10.8854 18.7355 10.7729C18.5636 10.6193 18.4046 10.4558 18.2455 10.2881C18.1195 10.1594 17.9864 10.0407 17.8524 9.92118C17.7307 9.80919 17.6178 9.68944 17.5039 9.56907C17.4131 9.47643 17.3188 9.38992 17.2223 9.30365C17.0953 9.19012 16.9744 9.07384 16.8569 8.94975C16.7099 8.79444 16.5548 8.65261 16.3956 8.51094C16.2936 8.41608 16.1996 8.31613 16.1049 8.21353C15.7546 7.84575 15.3816 7.59757 14.8718 7.59105C14.3022 7.60576 13.9933 7.83999 13.601 8.239ZM1.04864 7.66057C1.04864 10.6636 1.04864 13.6667 1.04864 16.7607C3.94236 16.7607 6.83608 16.7607 9.81749 16.7607C9.81749 13.7577 9.81749 10.7546 9.81749 7.66057C6.92377 7.66057 4.03005 7.66057 1.04864 7.66057ZM15.0406 16.798C14.9165 17.0375 14.9562 17.3353 14.957 17.6022C14.957 17.7143 14.955 17.8262 14.9528 17.9383C14.9526 18.0101 14.9524 18.0819 14.9524 18.1538C14.9521 18.2187 14.9517 18.2836 14.9514 18.3504C14.9908 18.5868 15.0611 18.6669 15.2249 18.8335C15.3698 18.8836 15.4651 18.8906 15.6164 18.8912C15.667 18.8914 15.7177 18.8917 15.7699 18.892C15.8255 18.8921 15.8811 18.8921 15.9383 18.8922C15.9969 18.8925 16.0554 18.8927 16.1158 18.893C16.2764 18.8936 16.437 18.894 16.5977 18.8942C16.6981 18.8943 16.7985 18.8945 16.8988 18.8948C17.213 18.8954 17.5271 18.8959 17.8413 18.8961C18.2038 18.8964 18.5663 18.8972 18.9288 18.8987C19.2091 18.8998 19.4894 18.9003 19.7697 18.9004C19.9371 18.9004 20.1045 18.9007 20.2718 18.9016C20.4586 18.9026 20.6453 18.9024 20.832 18.9021C20.8874 18.9025 20.9428 18.903 20.9998 18.9035C21.0508 18.9032 21.1017 18.9029 21.1542 18.9026C21.2204 18.9027 21.2204 18.9027 21.2879 18.9029C21.4776 18.8741 21.6067 18.7817 21.7423 18.6445C21.8665 18.405 21.8268 18.1072 21.826 17.8404C21.8259 17.7283 21.828 17.6163 21.8301 17.5042C21.8304 17.4324 21.8305 17.3606 21.8305 17.2888C21.8308 17.2239 21.8312 17.159 21.8315 17.0921C21.7921 16.8557 21.7219 16.7757 21.558 16.609C21.4131 16.5589 21.3178 16.5519 21.1666 16.5514C21.1159 16.5511 21.0652 16.5508 21.013 16.5505C20.9574 16.5504 20.9019 16.5504 20.8446 16.5503C20.7861 16.5501 20.7275 16.5498 20.6672 16.5496C20.5065 16.5489 20.3459 16.5486 20.1852 16.5483C20.0849 16.5482 19.9845 16.548 19.8841 16.5478C19.57 16.5471 19.2558 16.5466 18.9417 16.5464C18.5792 16.5462 18.2167 16.5453 17.8541 16.5438C17.5738 16.5427 17.2935 16.5422 17.0132 16.5421C16.8458 16.5421 16.6785 16.5418 16.5111 16.5409C16.3244 16.5399 16.1377 16.5401 15.9509 16.5404C15.8956 16.54 15.8402 16.5395 15.7831 16.539C15.7322 16.5393 15.6812 16.5396 15.6287 16.5399C15.5846 16.5398 15.5405 16.5397 15.495 16.5397C15.3053 16.5684 15.1762 16.6609 15.0406 16.798Z" fill="white"/>
          <path d="M22.1072 5.2534C22.5555 5.57619 22.8651 6.01656 23.0014 6.56806C23.0966 7.23432 23.0043 7.86146 22.6184 8.41415C22.278 8.83679 21.8492 9.14604 21.3152 9.22779C20.6188 9.27075 20.0617 9.16111 19.5124 8.68866C19.1419 8.32419 18.8874 7.86055 18.8583 7.32443C18.8572 7.24478 18.8571 7.16512 18.8581 7.08547C18.8585 7.04355 18.8589 7.00162 18.8592 6.95843C18.8729 6.42986 19.0311 6.03454 19.3666 5.6383C19.391 5.60767 19.4155 5.57704 19.4406 5.54548C20.1196 4.76022 21.2826 4.72778 22.1072 5.2534ZM20.0597 6.45332C19.8788 6.74082 19.8668 7.02317 19.9025 7.35721C19.9893 7.67243 20.1789 7.88547 20.4383 8.065C20.7149 8.20225 21.0035 8.21951 21.2952 8.12543C21.6177 7.97949 21.7904 7.78173 21.9485 7.45832C22.0471 7.15156 22.0278 6.88447 21.8998 6.58939C21.7447 6.2941 21.5255 6.09862 21.2178 5.99219C20.7119 5.94046 20.3856 6.04611 20.0597 6.45332Z" fill="white"/>
          <path d="M4.0854 8.86578C4.13258 8.8654 4.13258 8.8654 4.18073 8.86502C4.28499 8.86428 4.38925 8.86394 4.49352 8.86366C4.56598 8.86337 4.63844 8.86307 4.71089 8.86278C4.86295 8.86225 5.01501 8.86196 5.16706 8.86178C5.36168 8.8615 5.55627 8.86029 5.75088 8.85885C5.90063 8.85791 6.05037 8.85764 6.20011 8.85757C6.27184 8.85741 6.34357 8.85701 6.41529 8.85634C6.51581 8.85548 6.61629 8.85558 6.71681 8.85591C6.77396 8.85572 6.83111 8.85554 6.88999 8.85535C7.09919 8.88082 7.22481 8.96417 7.37442 9.11407C7.45918 9.28074 7.4539 9.39569 7.43227 9.58171C7.28237 9.86172 7.28237 9.86172 7.13997 9.93561C7.04808 9.9399 6.95603 9.94103 6.86404 9.94054C6.80941 9.94038 6.75477 9.94022 6.69849 9.94005C6.64121 9.93963 6.58394 9.9392 6.52493 9.93877C6.46729 9.93854 6.40964 9.93831 6.35024 9.93808C6.20752 9.93748 6.0648 9.93665 5.92208 9.93561C5.92251 10.0016 5.92294 10.0675 5.92339 10.1354C5.92734 10.7566 5.93026 11.3777 5.93217 11.9989C5.93319 12.3183 5.93457 12.6376 5.93678 12.9569C5.93889 13.2651 5.94006 13.5732 5.94056 13.8813C5.94093 13.999 5.94163 14.1166 5.94268 14.2342C5.94409 14.3988 5.94429 14.5634 5.9442 14.728C5.94525 14.8011 5.94525 14.8011 5.94632 14.8757C5.94503 15.0929 5.94156 15.2113 5.82935 15.3995C5.67222 15.5492 5.55674 15.5673 5.34262 15.5653C5.1594 15.5332 5.07428 15.4323 4.94776 15.2946C4.90269 15.1543 4.89302 15.0716 4.89319 14.927C4.89312 14.883 4.89305 14.8389 4.89298 14.7936C4.89316 14.7454 4.89333 14.6973 4.89351 14.6477C4.89351 14.5969 4.8935 14.546 4.89349 14.4937C4.89353 14.3255 4.89391 14.1572 4.89429 13.989C4.89438 13.8725 4.89445 13.7559 4.8945 13.6394C4.89468 13.3325 4.89516 13.0255 4.8957 12.7186C4.8962 12.4055 4.89642 12.0923 4.89667 11.7792C4.89719 11.1647 4.89802 10.5501 4.89904 9.93561C4.8649 9.93667 4.83076 9.93773 4.79558 9.93882C4.64029 9.94303 4.48501 9.94565 4.32968 9.94825C4.27595 9.94994 4.22223 9.95164 4.16688 9.95338C3.76711 9.95839 3.76711 9.95839 3.57363 9.84002C3.42544 9.6591 3.41863 9.5231 3.42006 9.29161C3.44783 9.11027 3.54485 9.03225 3.68115 8.92448C3.81801 8.85347 3.93231 8.86671 4.0854 8.86578Z" fill="white"/>
          <path d="M12.7886 20.9569C12.9284 21.0838 12.973 21.1758 13.0291 21.3581C13.0337 21.5926 12.953 21.7391 12.8038 21.9111C12.637 21.9953 12.4809 22.0006 12.3014 21.968C12.1224 21.867 12.0689 21.791 11.9848 21.5983C11.9544 21.3657 11.9914 21.2584 12.1066 21.058C12.3077 20.8615 12.5361 20.877 12.7886 20.9569Z" fill="white"/>
          </svg>
          `);
      GetTemplatesButton.attr("id", "send_template");
      GetTemplatesButton.attr("title", "Send Template");
      GetTemplatesButton.css({
        // display:"none",
        height: "40px",
        width: "40px",
        backgroundColor: "#128c7e",
        color: "#FFF",
        padding: "4px 8px",
        border: "none",
        borderRadius: "99999px",
        fontWeight: "bold",
        cursor: "pointer",
      });
  
      // TEXT INPUT ELEMENT
      var inputElement = $("<input>")
        .attr("type", "text")
        .attr("placeholder", " Type a message...");
  
      inputElement.css({
        border: "none",
        backgroundColor: "transparent",
        color: "#000000",
        boxShadow: "rgba(0, 0, 0, 0.5) 0px 0px 4px 0px",
        borderRadius: "999px",
        outline: "0",
        width: "100%",
        padding: "10px",
        flex: "1",
      });
  
      inputElement.appendTo(allElement);
  
      // SEND MESSAGE BUTTON ELEMENT
      var SendMessageButton = $("<button>");
      SendMessageButton.attr("id", "send_message");
      SendMessageButton.attr("title", "Send Message");
  
      var iconElement = $("<i>").addClass("fa fa-paper-plane");
  
      SendMessageButton.prepend(iconElement);
  
      SendMessageButton.css({
        height: "40px",
        width: "40px",
        backgroundColor: "#128c7e",
        color: "#FFF",
        padding: "4px 8px",
        border: "none",
        borderRadius: "9999px",
        fontWeight: "bold",
        fontSize: "18px",
        cursor: "pointer",
      });
  
      // SEND SESSION MESSAGE FUNCTION
      SendSessionMessageFunction();
  
      var showButtonClicked = true;
  
      // MATCH THE ROLES OF THE CURRENT USER
      var currentUserRoles = frappe.user_roles;
      var isAdmin = currentUserRoles.includes("Administrator");
      const hasWhatsAppManagerRole =
        currentUserRoles.includes("WhatsApp Manager");
  
      // IF THE DOC CONTAINS WHATSAPP NUMBER THE BUTTON WILL BE VISIBLE
      if (frm.doc.custom_whatsapp_number) {
        // ADD CUSTOM BUTTON FOR THE WHATSAPP CHAT
        frm.add_custom_button(
          '<i class="fa fa-whatsapp" aria-hidden="true" style="font-size:24px;color:#25d366" ></i>',
  
          // CLICK FUNCTION OF THE WHATSAPP CHAT CUSTOM BUTTON
          function () {
            // APPEND ALL THE ELEMENTS OF THE WHATSAPP CHAT UI
            container.empty();
            headingDiv.appendTo(container);
            MessageContainer.appendTo(container);
            MessageContainer.empty();
            allElement.appendTo(container);
  
            // CALL FUNCTION GET MEESGE HISTORY
            GetMessageHistoryFunction();
  
            // CLOSE BUTTON CLICK EVENT
            closeButtonElement.on("click", function () {
              container.hide();
            });
  
            // SHOW BUTTON EVENT
            if (showButtonClicked) {
              container.show();
              showButtonClicked = true;
            }
  
            // GET TEMPLATE BUTTON ADDED TO THE MAIN CONTAINER
            GetTemplatesButton.appendTo(allElement);
  
            // SEND MESSAGE BUTOON ADDED TO THE MAIN CONTAINER
            SendMessageButton.appendTo(allElement);
  
            // // ADD THE STATUS OF THE EXPIRED MESSAGES
            // if (!expiredMessageAdded) {
            //     inputElement.attr('disabled', 'disabled')
            //     inputElement.attr('placeholder', 'The chat has been expired')
            //     inputElement.css("cursor","not-allowed")
            //     expiredMessageAdded = true;
            // }
  
            // REPOSITION BUTTONS AS PER THE LAYOUT
            GetTemplatesButton.prependTo(allElement);
            SendMessageButton.appendTo(allElement);
  
            // GET THE TEMPLATE BUTTON CLICK EVENT
            GetTemplatesButton.click(function () {
              // SELECT TEMPLATE FUNCTION THE MAIN FUNCTION
              SelectTemplateFunction();
            }); // END GET THE TEMPLATE BUTTON CLICK EVENT
          } // CLICK FUNCTION OF THE WHATSAPP CHAT CUSTOM BUTTON
        ); // END ADD CUSTOM BUTTON FOR THE WHATSAPP CHAT
      } // END IF THE DOC CONTAINS WHATSAPP NUMBER THE BUTTON WILL BE VISIBLE
    }, // END OF REFRESH
  });
  