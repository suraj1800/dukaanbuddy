import os
import sys
import json
from typing import Dict, Any

# Ensure models root is in python path
current_dir = os.path.dirname(os.path.abspath(__file__))
models_dir = os.path.dirname(current_dir)
sys.path.insert(0, models_dir)

from parser import parse_with_local_rules


def run_evaluation() -> int:
    dataset_path = os.path.join(current_dir, "eval_dataset.json")
    if not os.path.exists(dataset_path):
        print(f"Dataset not found at {dataset_path}", flush=True)
        return 1

    with open(dataset_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    test_cases = data["cases"]
    total = len(test_cases)
    print(f"Running evaluation on {total} labeled utterances across English, Tamil, and Hindi...", flush=True)

    intent_correct = 0
    amount_correct = 0
    amount_applicable = 0
    customer_correct = 0
    customer_applicable = 0

    lang_stats = {
        "en": {"total": 0, "intent_correct": 0, "amount_correct": 0, "cust_correct": 0},
        "ta": {"total": 0, "intent_correct": 0, "amount_correct": 0, "cust_correct": 0},
        "hi": {"total": 0, "intent_correct": 0, "amount_correct": 0, "cust_correct": 0}
    }

    errors = []

    for idx, tc in enumerate(test_cases):
        res = parse_with_local_rules(
            tc["transcript"],
            tc["language"],
            tc["customers"]
        )

        lang = tc["language"]
        lang_stats[lang]["total"] += 1

        # 1. Intent check
        is_intent_ok = (res.intent == tc["expected_intent"])
        if is_intent_ok:
            intent_correct += 1
            lang_stats[lang]["intent_correct"] += 1
        else:
            errors.append(f"[{lang.upper()}] Intent mismatch: '{tc['transcript']}' -> got '{res.intent}', expected '{tc['expected_intent']}'")

        # 2. Amount check
        exp_amt = tc["expected_amount"]
        if exp_amt is not None:
            amount_applicable += 1
            is_amt_ok = (res.amount == exp_amt)
            if is_amt_ok:
                amount_correct += 1
                lang_stats[lang]["amount_correct"] += 1
            else:
                errors.append(f"[{lang.upper()}] Amount mismatch: '{tc['transcript']}' -> got {res.amount}, expected {exp_amt}")

        # 3. Customer check
        exp_cust = tc["expected_customer"]
        if exp_cust is not None:
            customer_applicable += 1
            is_cust_ok = (res.customer is not None and res.customer.lower() == exp_cust.lower())
            if is_cust_ok:
                customer_correct += 1
                lang_stats[lang]["cust_correct"] += 1
            else:
                errors.append(f"[{lang.upper()}] Customer mismatch: '{tc['transcript']}' -> got '{res.customer}', expected '{exp_cust}'")

    intent_acc = (intent_correct / total) * 100
    amount_acc = (amount_correct / amount_applicable * 100) if amount_applicable else 100.0
    customer_acc = (customer_correct / customer_applicable * 100) if customer_applicable else 100.0

    print("\n" + "=" * 60, flush=True)
    print("SMART KIRANA AI — NLU ACCURACY EVALUATION REPORT", flush=True)
    print("=" * 60, flush=True)
    print(f"Total Test Utterances:            {total}", flush=True)
    print(f"Overall Intent Accuracy:          {intent_acc:.2f}% (Target: >= 90.0%)", flush=True)
    print(f"Overall Amount Accuracy:          {amount_acc:.2f}% (Target: >= 90.0%)", flush=True)
    print(f"Overall Customer Match Accuracy:    {customer_acc:.2f}% (Target: >= 85.0%)", flush=True)
    print("-" * 60, flush=True)
    print("Per-Language Breakdown:", flush=True)
    for l, s in lang_stats.items():
        l_tot = s["total"]
        l_int = (s["intent_correct"] / l_tot) * 100 if l_tot else 0
        print(f"  [{l.upper()}] Intent: {l_int:.1f}% ({s['intent_correct']}/{l_tot})", flush=True)
    print("=" * 60, flush=True)

    if errors[:5]:
        print("Sample Mismatches (first 5):", flush=True)
        for err in errors[:5]:
            print(f"  - {err}", flush=True)
        print("=" * 60, flush=True)

    # Threshold checks
    passed = True
    if intent_acc < 90.0:
        print(f"FAILED: Intent accuracy {intent_acc:.2f}% is below 90.0% threshold.", flush=True)
        passed = False
    if amount_acc < 90.0:
        print(f"FAILED: Amount accuracy {amount_acc:.2f}% is below 90.0% threshold.", flush=True)
        passed = False
    if customer_acc < 85.0:
        print(f"FAILED: Customer match accuracy {customer_acc:.2f}% is below 85.0% threshold.", flush=True)
        passed = False

    if passed:
        print("SUCCESS: All accuracy metrics meet or exceed CI thresholds!", flush=True)
        return 0
    else:
        return 1


if __name__ == "__main__":
    exit_code = run_evaluation()
    sys.exit(exit_code)
