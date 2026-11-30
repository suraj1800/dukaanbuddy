
from flask import Blueprint, request, jsonify
from database import get_db_connection

customer_bp = Blueprint("customers", __name__)


# 1. Get all customers
@customer_bp.route("/customers", methods=["GET"])
def get_customers():

    conn = get_db_connection()

    customers = conn.execute("""
        SELECT
            c.id,
            c.name,
            COALESCE(
                SUM(
                    CASE
                        WHEN t.type = 'credit' THEN t.amount_rupees
                        WHEN t.type = 'payment' THEN -t.amount_rupees
                        ELSE 0
                    END
                ), 0
            ) AS balance
        FROM customers c
        LEFT JOIN transactions t ON c.id = t.customer_id
        WHERE c.deleted_at IS NULL
        GROUP BY c.id
        ORDER BY c.name
    """).fetchall()

    conn.close()

    return jsonify([dict(customer) for customer in customers])


# 2. Add a new customer
@customer_bp.route("/customers", methods=["POST"])
def add_customer():

    data = request.get_json(silent=True) or {}
    name = data.get("name", "").strip()

    if not name:
        return jsonify({"error": "Customer name is required"}), 400

    conn = get_db_connection()

    existing = conn.execute("""
        SELECT id FROM customers
        WHERE name = ? AND deleted_at IS NULL
    """, (name,)).fetchone()

    if existing:
        conn.close()
        return jsonify({"error": "Customer already exists"}), 409

    cursor = conn.execute(
        "INSERT INTO customers (name) VALUES (?)",
        (name,)
    )

    conn.commit()
    customer_id = cursor.lastrowid
    conn.close()

    return jsonify({
        "message": "Customer added successfully",
        "id": customer_id,
        "name": name
    }), 201


# 3. Delete a customer (soft delete)
@customer_bp.route("/customers/<int:customer_id>", methods=["DELETE"])
def delete_customer(customer_id):

    conn = get_db_connection()

    customer = conn.execute("""
        SELECT id FROM customers
        WHERE id = ? AND deleted_at IS NULL
    """, (customer_id,)).fetchone()

    if customer is None:
        conn.close()
        return jsonify({"error": "Customer not found"}), 404

    conn.execute("""
        UPDATE customers
        SET deleted_at = CURRENT_TIMESTAMP
        WHERE id = ?
    """, (customer_id,))

    conn.commit()
    conn.close()

    return jsonify({
        "message": "Customer deleted successfully"
    })


# 4. Get one customer
@customer_bp.route("/customers/<int:customer_id>", methods=["GET"])
def get_customer(customer_id):

    conn = get_db_connection()

    customer = conn.execute("""
        SELECT
            c.id,
            c.name,
            COALESCE(
                SUM(
                    CASE
                        WHEN t.type = 'credit' THEN t.amount_rupees
                        WHEN t.type = 'payment' THEN -t.amount_rupees
                        ELSE 0
                    END
                ), 0
            ) AS balance
        FROM customers c
        LEFT JOIN transactions t ON c.id = t.customer_id
        WHERE c.id = ? AND c.deleted_at IS NULL
        GROUP BY c.id
    """, (customer_id,)).fetchone()

    conn.close()

    if customer is None:
        return jsonify({"error": "Customer not found"}), 404

    return jsonify(dict(customer))
