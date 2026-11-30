
from flask import Blueprint, request, jsonify
from database import get_db_connection

transaction_bp = Blueprint("transactions", __name__)


# Add credit or payment
@transaction_bp.route("/transactions", methods=["POST"])
def add_transaction():

    data = request.get_json(silent=True) or {}

    customer_id = data.get("customer_id")
    transaction_type = data.get("type")
    amount = data.get("amount_rupees")
    confirmed = data.get("confirmed", False)

    # Validate input
    if customer_id is None or transaction_type is None or amount is None:
        return jsonify({"error": "Missing required details"}), 400

    if type(customer_id) is not int or customer_id <= 0:
        return jsonify({"error": "Invalid customer ID"}), 400

    if transaction_type not in ["credit", "payment"]:
        return jsonify({"error": "Invalid transaction type"}), 400

    if type(amount) is not int or amount <= 0:
        return jsonify({"error": "Amount must be a positive whole number"}), 400

    if confirmed is not True:
        return jsonify({"error": "Confirmation required"}), 400

    conn = get_db_connection()

    # Check customer
    customer = conn.execute(
        "SELECT id FROM customers WHERE id = ? AND deleted_at IS NULL",
        (customer_id,)
    ).fetchone()

    if customer is None:
        conn.close()
        return jsonify({"error": "Customer not found"}), 404

    # Calculate current balance
    result = conn.execute("""
        SELECT COALESCE(SUM(
            CASE
                WHEN type = 'credit' THEN amount_rupees
                WHEN type = 'payment' THEN -amount_rupees
                ELSE 0
            END
        ), 0) AS balance
        FROM transactions
        WHERE customer_id = ?
    """, (customer_id,)).fetchone()

    balance = result["balance"]

    # Prevent excess payment
    if transaction_type == "payment" and amount > balance:
        conn.close()
        return jsonify({"error": "Payment exceeds current balance"}), 400

    # Insert transaction
    cursor = conn.execute("""
        INSERT INTO transactions
        (customer_id, type, amount_rupees)
        VALUES (?, ?, ?)
    """, (customer_id, transaction_type, amount))

    conn.commit()
    transaction_id = cursor.lastrowid

    conn.close()

    return jsonify({
        "message": "Transaction added successfully",
        "transaction_id": transaction_id,
        "customer_id": customer_id,
        "type": transaction_type,
        "amount_rupees": amount,
        "new_balance": balance + amount if transaction_type == "credit" else balance - amount
    }), 201


# Get transaction history
@transaction_bp.route("/transactions", methods=["GET"])
def get_transactions():

    conn = get_db_connection()

    transactions = conn.execute("""
        SELECT
            t.id,
            t.customer_id,
            c.name AS customer_name,
            t.type,
            t.amount_rupees,
            t.created_at
        FROM transactions t
        JOIN customers c ON t.customer_id = c.id
        ORDER BY t.id DESC
    """).fetchall()

    conn.close()

    return jsonify([dict(row) for row in transactions])
