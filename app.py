from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
import json
import os
import uuid
from datetime import datetime
import hashlib

app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)

# Admin password (in production, use environment variable)
ADMIN_PASSWORD = "admin123"

# File paths
QUESTIONS_FILE = "questions.json"
SUMMARY_FILE = "quiz_summary.json"

# Initialize files if they don't exist
def initialize_files():
    if not os.path.exists(QUESTIONS_FILE):
        with open(QUESTIONS_FILE, 'w') as f:
            json.dump({
                "general": [
                    {
                        "id": str(uuid.uuid4()),
                        "question": "What is the capital of France?",
                        "options": ["London", "Berlin", "Paris", "Madrid"],
                        "correct": 3,
                        "category": "general"
                    },
                    {
                        "id": str(uuid.uuid4()),
                        "question": "Which planet is known as the Red Planet?",
                        "options": ["Venus", "Mars", "Jupiter", "Saturn"],
                        "correct": 2,
                        "category": "general"
                    }
                ],
                "science": [
                    {
                        "id": str(uuid.uuid4()),
                        "question": "What is the chemical symbol for water?",
                        "options": ["H2O", "CO2", "O2", "NaCl"],
                        "correct": 1,
                        "category": "science"
                    }
                ],
                "math": [
                    {
                        "id": str(uuid.uuid4()),
                        "question": "What is 2 + 2?",
                        "options": ["3", "4", "5", "6"],
                        "correct": 2,
                        "category": "math"
                    }
                ],
                "programming": [
                    {
                        "id": str(uuid.uuid4()),
                        "question": "Which language is known as the language of the web?",
                        "options": ["Python", "Java", "JavaScript", "C++"],
                        "correct": 3,
                        "category": "programming"
                    }
                ]
            }, f, indent=2)
    
    if not os.path.exists(SUMMARY_FILE):
        with open(SUMMARY_FILE, 'w') as f:
            json.dump([], f, indent=2)

initialize_files()

# Helper functions
def read_json(file_path):
    try:
        with open(file_path, 'r') as f:
            return json.load(f)
    except:
        return {}

def write_json(file_path, data):
    with open(file_path, 'w') as f:
        json.dump(data, f, indent=2)

def generate_certificate_id():
    return f"CERT-{uuid.uuid4().hex[:8].upper()}"

# Routes for serving HTML pages
@app.route('/')
def index():
    return send_file('index.html')

@app.route('/admin')
def admin():
    return send_file('admin.html')

@app.route('/certificate')
def certificate():
    return send_file('certificate.html')

# Serve static files (CSS, JS)
@app.route('/<path:filename>')
def serve_static(filename):
    return send_from_directory('.', filename)

# API Routes
@app.route('/api/validate_admin', methods=['POST'])
def validate_admin():
    data = request.json
    if data.get('password') == ADMIN_PASSWORD:
        return jsonify({"success": True})
    return jsonify({"success": False, "error": "Invalid password"}), 401

@app.route('/api/questions/<category>')
def get_questions(category):
    questions = read_json(QUESTIONS_FILE)
    category_questions = questions.get(category, [])
    return jsonify(category_questions)

@app.route('/api/all_questions')
def get_all_questions():
    questions = read_json(QUESTIONS_FILE)
    return jsonify(questions)

@app.route('/api/add_question', methods=['POST'])
def add_question():
    data = request.json
    questions = read_json(QUESTIONS_FILE)
    
    question_id = data.get('id') or str(uuid.uuid4())
    category = data['category']
    
    new_question = {
        "id": question_id,
        "question": data['question'],
        "options": data['options'],
        "correct": data['correct'],
        "category": category
    }
    
    if category not in questions:
        questions[category] = []
    
    if data.get('id'):
        # Update existing question
        for i, q in enumerate(questions[category]):
            if q['id'] == question_id:
                questions[category][i] = new_question
                break
    else:
        # Add new question
        questions[category].append(new_question)
    
    write_json(QUESTIONS_FILE, questions)
    return jsonify({"success": True, "question_id": question_id})

@app.route('/api/delete_question/<category>/<question_id>', methods=['DELETE'])
def delete_question(category, question_id):
    questions = read_json(QUESTIONS_FILE)
    
    if category in questions:
        questions[category] = [q for q in questions[category] if q['id'] != question_id]
        write_json(QUESTIONS_FILE, questions)
    
    return jsonify({"success": True})

@app.route('/api/submit_quiz', methods=['POST'])
def submit_quiz():
    data = request.json
    
    # Calculate score
    questions = read_json(QUESTIONS_FILE)
    category_questions = questions.get(data['category'], [])
    
    score = 0
    for answer in data['answers']:
        for q in category_questions:
            if q['id'] == answer['question_id']:
                if q['correct'] == answer['selected_option']:
                    score += 1
                break
    
    # Save result
    result = {
        "id": str(uuid.uuid4()),
        "name": data['name'],
        "email": data['email'],
        "category": data['category'],
        "score": score,
        "total": len(category_questions),
        "date": datetime.now().isoformat(),
        "certificate_id": generate_certificate_id()
    }
    
    summary = read_json(SUMMARY_FILE)
    summary.append(result)
    write_json(SUMMARY_FILE, summary)
    
    return jsonify(result)

@app.route('/api/participants')
def get_participants():
    summary = read_json(SUMMARY_FILE)
    return jsonify(summary)

@app.route('/api/generate_certificate/<participant_id>')
def generate_certificate(participant_id):
    summary = read_json(SUMMARY_FILE)
    
    for participant in summary:
        if participant['id'] == participant_id:
            return jsonify(participant)
    
    return jsonify({"error": "Participant not found"}), 404

if __name__ == '__main__':
    print("Starting Online Quiz System...")
    print("Access the quiz at: http://localhost:5000")
    print("Access admin panel at: http://localhost:5000/admin")
    app.run(debug=True, port=5000)