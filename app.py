from flask import Flask
from flask_cors import CORS
from config import Config
from routes.admin import admin_bp
from routes.faculty import faculty_bp
from routes.student import student_bp
from routes.main import main_bp
from routes.api import api_bp
import os

app = Flask(__name__)
CORS(app)
app.config.from_object(Config)

import logging
class EndpointFilter(logging.Filter):
    def filter(self, record):
        return '/api/attendance' not in record.getMessage()

logging.getLogger("werkzeug").addFilter(EndpointFilter())
os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)


app.register_blueprint(main_bp)
app.register_blueprint(admin_bp)
app.register_blueprint(faculty_bp)
app.register_blueprint(student_bp)
app.register_blueprint(api_bp)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
