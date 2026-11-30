from flask import Flask, jsonify
from flask_cors import CORS

from database import create_tables
from customer_routes import customer_bp

# Create Flask application
app = Flask(__name__)

# Allow frontend to communicate with backend
CORS(app)

# Register customer APIs
app.register_blueprint(customer_bp)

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