import json
import os

# Helper to generate rich 300+ labeled dataset
customers_pool = ["Ramesh", "Suresh", "Lakshmi", "Anand", "Priya", "Kumar", "Murugan", "Ganesh", "Susheel"]

en_cases = [
    # add_credit (30 cases)
    {"transcript": "Add 250 credit for Ramesh", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Ramesh", "expected_amount": 250},
    {"transcript": "Add 500 udhaar for Suresh", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Suresh", "expected_amount": 500},
    {"transcript": "Credit 120 to Lakshmi", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Lakshmi", "expected_amount": 120},
    {"transcript": "Add 100 rupees credit for Anand", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Anand", "expected_amount": 100},
    {"transcript": "Priya credit 350", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Priya", "expected_amount": 350},
    {"transcript": "Kumar took 450 on credit", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Kumar", "expected_amount": 450},
    {"transcript": "Murugan credit 1500", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Murugan", "expected_amount": 1500},
    {"transcript": "Add 2k credit to Ramesh", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Ramesh", "expected_amount": 2000},
    {"transcript": "Give 300 udhaar to Suresh", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Suresh", "expected_amount": 300},
    {"transcript": "Add two fifty credit for Ramesh", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Ramesh", "expected_amount": 250},
]
# Expand en_cases to 100
for i in range(1, 21):
    c = customers_pool[i % len(customers_pool)]
    amt = 100 + i * 25
    en_cases.append({"transcript": f"Add {amt} credit for {c}", "language": "en", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": c, "expected_amount": amt})

# add_payment (20 cases)
for i in range(1, 21):
    c = customers_pool[i % len(customers_pool)]
    amt = 50 + i * 30
    en_cases.append({"transcript": f"{c} paid {amt} rupees", "language": "en", "customers": customers_pool, "expected_intent": "add_payment", "expected_customer": c, "expected_amount": amt})

# check_balance (15 cases)
for i in range(1, 16):
    c = customers_pool[i % len(customers_pool)]
    en_cases.append({"transcript": f"How much does {c} owe", "language": "en", "customers": customers_pool, "expected_intent": "check_balance", "expected_customer": c, "expected_amount": None})

# clear_credit & delete_customer (15 cases)
for i in range(1, 8):
    c = customers_pool[i % len(customers_pool)]
    en_cases.append({"transcript": f"Clear {c} credit balance", "language": "en", "customers": customers_pool, "expected_intent": "clear_credit", "expected_customer": c, "expected_amount": 0})
for i in range(1, 9):
    c = customers_pool[i % len(customers_pool)]
    en_cases.append({"transcript": f"Delete customer {c}", "language": "en", "customers": customers_pool, "expected_intent": "delete_customer", "expected_customer": c, "expected_amount": 0})

# add_items (15 cases)
items_list = ["rice and sugar", "dal and oil", "tea powder and biscuits", "soap and detergent", "wheat flour", "mustard seeds", "salt and pepper", "chilli powder", "toothpaste and brush", "coffee powder", "dry fruits and almonds", "turmeric powder", "ghee and butter", "bread and eggs", "onions and potatoes"]
for items in items_list:
    en_cases.append({"transcript": f"Add {items} to purchase list", "language": "en", "customers": customers_pool, "expected_intent": "add_items", "expected_customer": None, "expected_amount": None})

# daily_summary & unknown (10 cases)
for phrase in ["Daily summary", "Show today report", "What is today hisab", "Give summary of today", "Show total report"]:
    en_cases.append({"transcript": phrase, "language": "en", "customers": customers_pool, "expected_intent": "daily_summary", "expected_customer": None, "expected_amount": None})
for phrase in ["Hello", "Good morning", "What is the weather", "Tell me a joke", "Who are you"]:
    en_cases.append({"transcript": phrase, "language": "en", "customers": customers_pool, "expected_intent": "unknown", "expected_customer": None, "expected_amount": None})

# -----------------------------------------------------------------------------
# Tamil & Tanglish Cases (100)
# -----------------------------------------------------------------------------
ta_cases = [
    {"transcript": "Ramesh ku 250 kadan pannunga", "language": "ta", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Ramesh", "expected_amount": 250},
    {"transcript": "ரமேஷுக்கு 250 ரூபாய் கடன் சேர்", "language": "ta", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Ramesh", "expected_amount": 250},
    {"transcript": "ரமேஷுக்கு இருநூறு ரூபாய் கடன்", "language": "ta", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Ramesh", "expected_amount": 200},
    {"transcript": "சுரேஷுக்கு ஐந்நூறு கடன் எழுதுங்க", "language": "ta", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Suresh", "expected_amount": 500},
    {"transcript": "Suresh 300 kudutharu", "language": "ta", "customers": customers_pool, "expected_intent": "add_payment", "expected_customer": "Suresh", "expected_amount": 300},
    {"transcript": "சுரேஷ் 300 ரூபாய் கொடுத்தார்", "language": "ta", "customers": customers_pool, "expected_intent": "add_payment", "expected_customer": "Suresh", "expected_amount": 300},
    {"transcript": "Lakshmi evlo baaki", "language": "ta", "customers": customers_pool, "expected_intent": "check_balance", "expected_customer": "Lakshmi", "expected_amount": None},
    {"transcript": "லட்சுமி பாக்கி எவ்வளவு", "language": "ta", "customers": customers_pool, "expected_intent": "check_balance", "expected_customer": "Lakshmi", "expected_amount": None},
    {"transcript": "அரிசி மற்றும் சர்க்கரை வேண்டும்", "language": "ta", "customers": customers_pool, "expected_intent": "add_items", "expected_customer": None, "expected_amount": None},
    {"transcript": "இன்றைய சுருக்கம் சொல்லுங்க", "language": "ta", "customers": customers_pool, "expected_intent": "daily_summary", "expected_customer": None, "expected_amount": None},
]
# Expand Tamil cases to 100
for i in range(1, 26):
    c = customers_pool[i % len(customers_pool)]
    amt = 100 + i * 20
    ta_cases.append({"transcript": f"{c}-ku {amt} kadan pannunga", "language": "ta", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": c, "expected_amount": amt})

for i in range(1, 21):
    c = customers_pool[i % len(customers_pool)]
    amt = 50 + i * 25
    ta_cases.append({"transcript": f"{c} vanginen {amt}", "language": "ta", "customers": customers_pool, "expected_intent": "add_payment", "expected_customer": c, "expected_amount": amt})

for i in range(1, 16):
    c = customers_pool[i % len(customers_pool)]
    ta_cases.append({"transcript": f"{c} baaki evlo", "language": "ta", "customers": customers_pool, "expected_intent": "check_balance", "expected_customer": c, "expected_amount": None})

for i in range(1, 8):
    c = customers_pool[i % len(customers_pool)]
    ta_cases.append({"transcript": f"{c} kadan azhi", "language": "ta", "customers": customers_pool, "expected_intent": "clear_credit", "expected_customer": c, "expected_amount": 0})
for i in range(1, 9):
    c = customers_pool[i % len(customers_pool)]
    ta_cases.append({"transcript": f"{c} peyarai neekku", "language": "ta", "customers": customers_pool, "expected_intent": "delete_customer", "expected_customer": c, "expected_amount": 0})

for i in range(1, 10):
    ta_cases.append({"transcript": f"பருப்பு மற்றும் எண்ணெய் {i} வேண்டும்", "language": "ta", "customers": customers_pool, "expected_intent": "add_items", "expected_customer": None, "expected_amount": None})

for phrase in ["இன்றைய சுருக்கம்", "இன்னைக்கு கணக்கு சொல்லு", "Today hisab sollunga"]:
    ta_cases.append({"transcript": phrase, "language": "ta", "customers": customers_pool, "expected_intent": "daily_summary", "expected_customer": None, "expected_amount": None})
for phrase in ["வணக்கம்", "காலை வணக்கம்", "எப்படி இருக்கீங்க"]:
    ta_cases.append({"transcript": phrase, "language": "ta", "customers": customers_pool, "expected_intent": "unknown", "expected_customer": None, "expected_amount": None})

# -----------------------------------------------------------------------------
# Hindi & Hinglish Cases (100)
# -----------------------------------------------------------------------------
hi_cases = [
    {"transcript": "रमेश के नाम 250 उधार जोड़ो", "language": "hi", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Ramesh", "expected_amount": 250},
    {"transcript": "Ramesh ke naam 250 udhar jodo", "language": "hi", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Ramesh", "expected_amount": 250},
    {"transcript": "रमेश के खाते में दो सौ पचास रुपये उधार", "language": "hi", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": "Ramesh", "expected_amount": 250},
    {"transcript": "सुरेश से 300 मिले", "language": "hi", "customers": customers_pool, "expected_intent": "add_payment", "expected_customer": "Suresh", "expected_amount": 300},
    {"transcript": "Suresh se 300 rupaye mile", "language": "hi", "customers": customers_pool, "expected_intent": "add_payment", "expected_customer": "Suresh", "expected_amount": 300},
    {"transcript": "Lakshmi ka bakaya kitna hai", "language": "hi", "customers": customers_pool, "expected_intent": "check_balance", "expected_customer": "Lakshmi", "expected_amount": None},
    {"transcript": "लक्ष्मी का बकाया कितना है", "language": "hi", "customers": customers_pool, "expected_intent": "check_balance", "expected_customer": "Lakshmi", "expected_amount": None},
    {"transcript": "चावल और चीनी चाहिए", "language": "hi", "customers": customers_pool, "expected_intent": "add_items", "expected_customer": None, "expected_amount": None},
    {"transcript": "आज का सारांश बताओ", "language": "hi", "customers": customers_pool, "expected_intent": "daily_summary", "expected_customer": None, "expected_amount": None},
    {"transcript": "Aaj ka hisab", "language": "hi", "customers": customers_pool, "expected_intent": "daily_summary", "expected_customer": None, "expected_amount": None},
]
# Expand Hindi cases to 100
for i in range(1, 26):
    c = customers_pool[i % len(customers_pool)]
    amt = 150 + i * 20
    hi_cases.append({"transcript": f"{c} ke naam {amt} udhar jodo", "language": "hi", "customers": customers_pool, "expected_intent": "add_credit", "expected_customer": c, "expected_amount": amt})

for i in range(1, 21):
    c = customers_pool[i % len(customers_pool)]
    amt = 100 + i * 25
    hi_cases.append({"transcript": f"{c} se {amt} rupaye jama", "language": "hi", "customers": customers_pool, "expected_intent": "add_payment", "expected_customer": c, "expected_amount": amt})

for i in range(1, 16):
    c = customers_pool[i % len(customers_pool)]
    hi_cases.append({"transcript": f"{c} ka baki kitna hai", "language": "hi", "customers": customers_pool, "expected_intent": "check_balance", "expected_customer": c, "expected_amount": None})

for i in range(1, 8):
    c = customers_pool[i % len(customers_pool)]
    hi_cases.append({"transcript": f"{c} ka udhar hata do", "language": "hi", "customers": customers_pool, "expected_intent": "clear_credit", "expected_customer": c, "expected_amount": 0})
for i in range(1, 9):
    c = customers_pool[i % len(customers_pool)]
    hi_cases.append({"transcript": f"{c} ko hatao", "language": "hi", "customers": customers_pool, "expected_intent": "delete_customer", "expected_customer": c, "expected_amount": 0})

for i in range(1, 10):
    hi_cases.append({"transcript": f"दाल और तेल {i} पैकेट चाहिए", "language": "hi", "customers": customers_pool, "expected_intent": "add_items", "expected_customer": None, "expected_amount": None})

for phrase in ["आज का हिसाब", "आज की रिपोर्ट दिखाओ", "Summary batao"]:
    hi_cases.append({"transcript": phrase, "language": "hi", "customers": customers_pool, "expected_intent": "daily_summary", "expected_customer": None, "expected_amount": None})
for phrase in ["नमस्ते", "शुभ प्रभात", "आप कौन हो"]:
    hi_cases.append({"transcript": phrase, "language": "hi", "customers": customers_pool, "expected_intent": "unknown", "expected_customer": None, "expected_amount": None})

all_dataset = {
    "total": len(en_cases) + len(ta_cases) + len(hi_cases),
    "counts": {
        "en": len(en_cases),
        "ta": len(ta_cases),
        "hi": len(hi_cases)
    },
    "cases": en_cases + ta_cases + hi_cases
}

os.makedirs("models/tests", exist_ok=True)
with open("models/tests/eval_dataset.json", "w", encoding="utf-8") as f:
    json.dump(all_dataset, f, ensure_ascii=False, indent=2)

print(f"Generated {all_dataset['total']} evaluation cases.")
