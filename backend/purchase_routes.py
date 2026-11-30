
from flask import Blueprint, request, jsonify
from database import get_db_connection
import sqlite3

purchase_bp = Blueprint("purchases", __name__)


# Add purchase item
@purchase_bp.route("/purchases", methods=["POST"])
def add_purchase():

    data = request.get_json(silent=True) or {}
    item_name = data.get("item_name", "").strip()

    if not item_name:
        return jsonify({"error": "Item name is required"}), 400

    conn = get_db_connection()

    try:
        cursor = conn.execute(
            "INSERT INTO purchases (item_name) VALUES (?)",
            (item_name,)
        )
        conn.commit()

        item_id = cursor.lastrowid
        conn.close()

        return jsonify({
            "message": "Purchase item added successfully",
            "id": item_id,
            "item_name": item_name
        }), 201

    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "Item already exists"}), 409


# Get all purchase items
@purchase_bp.route("/purchases", methods=["GET"])
def get_purchases():

    conn = get_db_connection()

    items = conn.execute("""
        SELECT id, item_name, created_at
        FROM purchases
        ORDER BY id DESC
    """).fetchall()

    conn.close()

    return jsonify([dict(item) for item in items])


# Delete purchase item
@purchase_bp.route("/purchases/<int:item_id>", methods=["DELETE"])
def delete_purchase(item_id):

    conn = get_db_connection()

    cursor = conn.execute(
        "DELETE FROM purchases WHERE id = ?",
        (item_id,)
    )

    conn.commit()
    deleted = cursor.rowcount
    conn.close()

    if deleted == 0:
        return jsonify({"error": "Item not found"}), 404

    return jsonify({
        "message": "Purchase item deleted successfully"
    })
