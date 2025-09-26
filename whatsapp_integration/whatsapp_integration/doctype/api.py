@frappe.whitelist(allow_guest=True)  
def get_template_sample(phone):
    temp_id = frappe.db.get_value("wati call message log", filters={'name': phone}, fieldname="data")
    json_data = json.loads(temp_id)

    for item in json_data['data']:
        if 'template_name' not in item:
            continue
        
        template_name = item['template_name']
        paraJson = item['parameteres']
        values = [param['value'] for param in paraJson]
        
        templates = frappe.db.get_all("Templates", filters={'template_name': template_name}, fields=["template_name", "sample"])

        tempPara = [] 
        template_parameters = {}  
        sample = ""  
        
        for template in templates:
            if 'sample' in template:
                sample = template.get("sample")
                
                tempPara = re.findall(r"{{(.*?)}}", sample)
                
                template_parameters = {
                    "template_name": template.get("template_name"),
                    "parameters": tempPara
                }
        
        replaced_parameters = [values[i] if i < len(values) else param for i, param in enumerate(tempPara)]
        modified_tempPara = {
            "template_name": template_parameters.get("template_name"),
            "parameters": replaced_parameters
        }
        
        modified_sample = sample
        for i, param in enumerate(tempPara):
            modified_sample = modified_sample.replace("{{" + param + "}}", replaced_parameters[i])
        
        item['modified_sample'] = modified_sample 

    frappe.db.set_value("wati call message log", phone, 'data', json.dumps(json_data))
    frappe.db.commit()
    return "OK"
   

def whatsapp_keys_details():
    access_token = frappe.db.get_single_value("WhatsApp Api", "access_token")
    api_endpoint = frappe.db.get_single_value("WhatsApp Api", "api_endpoint")
    name_type = frappe.db.get_single_value("WhatsApp Api", "name_type")
    version = frappe.db.get_single_value("WhatsApp Api", "version")
    return access_token, api_endpoint, name_type, version


def map_dynamic_filelds_for_wati(l_mobile, doctype="", data=""):
    data1 = json.loads(data)
    list = []
    list.clear()
    value_v = []
    value_n = []
    static = []
    dynamic = []
    for i in data1:
        if i["is_dynamic"] == 1:
            dynamic.append(i)
        if i["is_dynamic"] == 0:
            static.append(i)

    for i in dynamic:
        value_v.append(i["value"])
        value_n.append(i["name"])

    final_values = []
    for i in value_v:
        if i == "value":
            return "Terminate"
        elif doctype == "Opportunity":
            final_values.append(
                frappe.db.get_value(
                    f"{doctype}", filters={"whatsapp": l_mobile}, fieldname=[f"{i}"]
                )
            )
        elif doctype == "Equipment":
            final_values.append(
                frappe.db.get_value(
                    "Item", filters={"whatsapp_no": l_mobile}, fieldname=[f"{i}"]
                )
            )
        else:
            final_values.append(
                frappe.db.get_value(
                    f"{doctype}", filters={"whatsapp_no": l_mobile}, fieldname=[f"{i}"]
                )
            )
    for i in range(0, len(final_values)):
        dict = {"name": value_n[i], "value": final_values[i]}
        list.append(dict)
    for i in static:
        list.append({"name": i["name"], "value": i["value"]})
    return list



def set_data_in_wati_call_log(number, response):
    f_data = frappe.db.get_value("wati call message log", f"{number}", "data")
    if f_data is not None:
        raw_data = json.loads(f_data)
        response_data = json.loads(response.text)
        raw_data["data"].append(response_data)
        data = json.dumps(raw_data)
        frappe.db.set_value("wati call message log", f"{number}", {"data": f"{data}"})
    else:
        data = {"data": []}
        response_data = json.loads(response.text)
        data["data"].append(response_data)
        data = json.dumps(data)
        doc = frappe.get_doc(
            {
                "doctype": "wati call message log",
                "phone": f"{number}",
                "data": f"{data}",
            }
        )
        doc.insert()
        frappe.db.commit()


@frappe.whitelist(allow_guest=True)
def comment(number, message="", template_name="", bt="", bt1=""):
    if bt1:
        bt = json.loads(bt1)
    name = frappe.session.user
    l_name = frappe.db.get_value(
        "Lead", filters={"whatsapp_no": number}, fieldname=["name"]
    )
    o_name = frappe.db.get_value(
        "Opportunity", filters={"whatsapp": number}, fieldname=["name"]
    )
    r_name = frappe.db.get_value(
        "Raw Data", filters={"whatsapp_no": number}, fieldname=["full_name"]
    )
    c_name = frappe.db.get_value(
        "Customer", filters={"whatsapp_no": number}, fieldname=["customer_name"]
    )
    e_name = frappe.db.get_value(
        "Item", filters={"whatsapp_no": number}, fieldname=["name"]
    )
    s_name = frappe.db.get_value(
        "Supplier", filters={"whatsapp_no": number}, fieldname=["name"]
    )

    if message != "":
        content = f"<div class='card'><b style='color: green' class='px-2 pt-2'>Whatsapp Message Sent: </b> <span class='px-2 pb-2'>{message}</span></div>"
    else:
        sample = frappe.db.get_value(
            "Templates", filters={"template_name": template_name}, fieldname=["sample"]
        )
        sample = sample.replace("{{", "{")
        sample = sample.replace("}}", "}")
        list1 = []
        keysList = []
        keysList.clear()
        for i in range(0, len(bt)):
            keysList.append(bt[i]["name"])
        list1.clear()
        for i in range(0, len(bt)):
            list1.append(bt[i]["value"])
        res = dict(map(lambda i, j: (i, j), keysList, list1))
        formatted = sample.format(**res)
        content = f"<div class='card'><b style='color: green' class='px-2 pt-2'><i class='fa fa-whatsapp' aria-hidden='true'> Whatsapp Template Sent: </i></b> <a href='/app/templates/{template_name}' class='px-2 pb-2'>{formatted}</a></div>"

    if l_name:
        set_comment("Lead", l_name, name, content)
    if e_name:
        set_comment("Item", e_name, name, content)
    if s_name:
        set_comment("Supplier", s_name, name, content)
    if o_name:
        set_comment("Opportunity", o_name, name, content)
    if r_name:
        set_comment("Raw Data", r_name, name, content)
    if c_name:
        set_comment("Customer", c_name, name, content)
    return "okey"


@frappe.whitelist()
def send_whatsapp_message(
    number, message="", template_name="", data="", doctype="", current_date=""
):
    if frappe.db.get_single_value("WhatsApp Api", "disabled"):
        return "Your WhatsApp api key is not set or may be disabled"
    access_token, api_endpoint, name_type, version = whatsapp_keys_details()
    headers = {"Content-Type": "text/json", "Authorization": access_token}
    # template_name1 = frappe.db.get_value("Templates", template_name, "template_name")
    template_name1 = template_name
    url = f"{api_endpoint}/{name_type}/{version}/sendTemplateMessage?whatsappNumber=91{number}"
    if template_name1 != "":
        # doctype = frappe.db.get_value("Templates", template_name, ['template_doctype'])
        # bt = bulk_templates(template=template_name, l_mobile=number, doctype=doctype)

        bt = map_dynamic_filelds_for_wati(number, doctype, data)
        if bt == "Terminate":
            payload = {
                "broadcast_name": template_name1,
                "template_name": template_name1,
            }
        else:
            payload = {
                "parameters": bt,
                "broadcast_name": template_name1,
                "template_name": template_name1,
            }
        response = requests.post(url, json=payload, headers=headers)
        set_data_in_wati_call_log(number, response)
        comment(number, template_name=template_name1, bt=bt)
        # return response.text

    else:
        url = f"{api_endpoint}/{name_type}/{version}/sendSessionMessage/91{number}?messageText={message}"
        response = requests.post(url, headers=headers)
        set_data_in_wati_call_log(number, response)
        comment(number, message)
        # print("\n\n asdfasdf", response, "\n\n")
        # return response.text

    temp_id = frappe.db.get_value(
        "wati call message log", filters={"name": number}, fieldname="data"
    )
    json_data = json.loads(temp_id)
    if json_data["data"]:
        json_data["data"][-1]["send_time"] = current_date
    else:
        json_data["data"] = [{"send_time": current_date}]

    frappe.db.set_value("wati call message log", number, "data", json.dumps(json_data))
    frappe.db.commit()




@frappe.whitelist()
def send_whatsapp_message(number, message="", template_name="", data="", doctype=""):
    # number = int(number)
    if frappe.db.get_single_value("WhatsApp Api", "disabled"):
        return "Your WhatsApp api key is not set or may be disabled"
    access_token, api_endpoint, name_type, version = whatsapp_keys_details()
    headers = {"Content-Type": "text/json", "Authorization": access_token}
    # template_name1 = frappe.db.get_value("Templates", template_name, "template_name")
    template_name1 = template_name
    url = f"{api_endpoint}/{name_type}/{version}/sendTemplateMessage?whatsappNumber=91{number}"
    if template_name1 != "":
        # doctype = frappe.db.get_value("Templates", template_name, ['template_doctype'])
        # bt = bulk_templates(template=template_name, l_mobile=number, doctype=doctype)
        bt = map_dynamic_filelds_for_wati(number, doctype, data)
        if bt == "Terminate":
            payload = {
                "broadcast_name": template_name1,
                "template_name": template_name1,
            }
        else:
            payload = {
                "parameters": bt,
                "broadcast_name": template_name1,
                "template_name": template_name1,
            }
        response = requests.post(url, json=payload, headers=headers)
        set_data_in_wati_call_log(number, response)
        comment(number, template_name=template_name1, bt=bt)
        return response.text
    else:
        url = f"{api_endpoint}/{name_type}/{version}/sendSessionMessage/91{number}?messageText={message}"
        response = requests.post(url, headers=headers)
        set_data_in_wati_call_log(number, response)
        comment(number, message)
        # print("\n\n asdfasdf", response, "\n\n")
        return response.text
