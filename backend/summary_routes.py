
from flask import Blueprint, jsonify
from database import get_db_connection

summary_bp = Blueprint("summary", __name__)


@summary_bp.route("/summary", methods=["GET"])
def get_daily_summary():

    conn = get_db_connection()

    # Today's credit and payment totals
    result = conn.execute("""
        SELECT
            COUNT(*) AS total_transactions,

            COALESCE(SUM(
                CASE WHEN type = 'credit'
                THEN amount_rupees ELSE 0 END
            ), 0) AS total_credit,

            COALESCE(SUM(
                CASE WHEN type = 'payment'
                THEN amount_rupees ELSE 0 END
            ), 0) AS total_payments

        FROM transactions
        WHERE DATE(created_at) = DATE('now', 'localtime')
    """).fetchone()

    # Total purchase items
    purchase_result = conn.execute("""
        SELECT COUNT(*) AS total_purchases
        FROM purchases
    """).fetchone()

    conn.close()

    return jsonify({
        "total_transactions": result["total_transactions"],
        "total_credit": result["total_credit"],
        "total_payments": result["total_payments"],
        "total_purchases": purchase_result["total_purchases"]
    })
