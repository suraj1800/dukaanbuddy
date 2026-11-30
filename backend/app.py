from flask import Flask, jsonify
from flask_cors import CORS
from transaction_routes import transaction_bp
from database import create_tables
from customer_routes import customer_bp
from purchase_routes import purchase_bp
from summary_routes import summary_bp
# Create Flask application
app = Flask(__name__)

# Allow frontend to communicate with backend
CORS(app)

# Register customer APIs
app.register_blueprint(customer_bp)
app.register_blueprint(transaction_bp)
app.register_blueprint(purchase_bp)
app.register_blueprint(summary_bp)
# Create database tables
create_tables()


# Home route
@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Welcome to DukaanBuddy Backend!",
        "status": "Running"
    })


# Health route
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "application": "Dukaanbuddy"
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)