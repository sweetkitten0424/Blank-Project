import os
from datetime import timedelta
from flask import Flask, jsonify, request, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__, static_folder="../frontend", static_url_path="/")
CORS(app, supports_credentials=True)

# Basic configuration
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "dev-secret")
app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "jwt-dev-secret")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(days=7)

# SQLite database
db_path = os.getenv("DATABASE_URL", "sqlite:///db.sqlite")
app.config["SQLALCHEMY_DATABASE_URI"] = db_path
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)
jwt = JWTManager(app)

# Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    name = db.Column(db.String(255), nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)

    enrollments = db.relationship("Enrollment", backref="user", lazy=True)
    progresses = db.relationship("Progress", backref="user", lazy=True)

    def set_password(self, password: str):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)


class Course(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=False)

    lessons = db.relationship("Lesson", backref="course", lazy=True)


class Lesson(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey("course.id"), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    content = db.Column(db.Text, nullable=False)
    video_url = db.Column(db.String(512), nullable=True)

    exercises = db.relationship("Exercise", backref="lesson", lazy=True)


class Exercise(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    lesson_id = db.Column(db.Integer, db.ForeignKey("lesson.id"), nullable=False)
    prompt = db.Column(db.Text, nullable=False)
    # multiple-choice choices
    choices = db.relationship("Choice", backref="exercise", lazy=True)
    correct_choice_id = db.Column(db.Integer, nullable=False)


class Choice(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    exercise_id = db.Column(db.Integer, db.ForeignKey("exercise.id"), nullable=False)
    text = db.Column(db.String(255), nullable=False)


class Enrollment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    course_id = db.Column(db.Integer, db.ForeignKey("course.id"), nullable=False)


class Progress(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    lesson_id = db.Column(db.Integer, db.ForeignKey("lesson.id"), nullable=False)
    completed = db.Column(db.Boolean, default=False)


class Submission(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    exercise_id = db.Column(db.Integer, db.ForeignKey("exercise.id"), nullable=False)
    choice_id = db.Column(db.Integer, db.ForeignKey("choice.id"), nullable=False)
    correct = db.Column(db.Boolean, default=False)


def seed_data():
    if Course.query.count() > 0:
        return

    course = Course(title="Intro to Algebra", description="Learn the basics of algebra: variables, expressions, equations.")
    db.session.add(course)
    db.session.flush()

    lesson1 = Lesson(
        course_id=course.id,
        title="Variables and Expressions",
        content="A variable represents an unknown value. Expressions combine variables and numbers.",
        video_url="https://www.youtube.com/embed/QgfhGkeC2lQ"
    )
    db.session.add(lesson1)
    db.session.flush()

    ex1 = Exercise(lesson_id=lesson1.id, prompt="What is the value of x in: x + 3 = 5?")
    db.session.add(ex1)
    db.session.flush()

    c1 = Choice(exercise_id=ex1.id, text="2")
    c2 = Choice(exercise_id=ex1.id, text="3")
    c3 = Choice(exercise_id=ex1.id, text="5")
    db.session.add_all([c1, c2, c3])
    db.session.flush()

    ex1.correct_choice_id = c1.id

    lesson2 = Lesson(
        course_id=course.id,
        title="Solving Simple Equations",
        content="Solve equations by isolating the variable on one side.",
        video_url="https://www.youtube.com/embed/jlS0U1pGO9A"
    )
    db.session.add(lesson2)
    db.session.flush()

    ex2 = Exercise(lesson_id=lesson2.id, prompt="Solve: 2x = 10, x = ?")
    db.session.add(ex2)
    db.session.flush()
    c21 = Choice(exercise_id=ex2.id, text="3")
    c22 = Choice(exercise_id=ex2.id, text="5")
    c23 = Choice(exercise_id=ex2.id, text="10")
    db.session.add_all([c21, c22, c23])
    db.session.flush()
    ex2.correct_choice_id = c22.id

    db.session.commit()


@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.route("/<path:filename>")
def static_files(filename):
    # Serve frontend files
    return send_from_directory(app.static_folder, filename)


@app.post("/api/register")
def register():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    name = data.get("name", "").strip()
    password = data.get("password", "")
    if not email or not name or not password:
        return jsonify({"error": "Missing required fields"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already registered"}), 400

    user = User(email=email, name=name)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    access_token = create_access_token(identity=user.id)
    return jsonify({"access_token": access_token, "user": {"id": user.id, "email": user.email, "name": user.name}})


@app.post("/api/login")
def login():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid credentials"}), 401

    access_token = create_access_token(identity=user.id)
    return jsonify({"access_token": access_token, "user": {"id": user.id, "email": user.email, "name": user.name}})


@app.get("/api/courses")
def get_courses():
    courses = Course.query.all()
    return jsonify([
        {"id": c.id, "title": c.title, "description": c.description}
        for c in courses
    ])


@app.get("/api/courses/<int:course_id>")
def get_course(course_id):
    c = Course.query.get_or_404(course_id)
    lessons = Lesson.query.filter_by(course_id=c.id).all()
    return jsonify({
        "id": c.id,
        "title": c.title,
        "description": c.description,
        "lessons": [
            {"id": l.id, "title": l.title, "video_url": l.video_url}
            for l in lessons
        ]
    })


@app.get("/api/lessons/<int:lesson_id>")
def get_lesson(lesson_id):
    l = Lesson.query.get_or_404(lesson_id)
    return jsonify({
        "id": l.id,
        "course_id": l.course_id,
        "title": l.title,
        "content": l.content,
        "video_url": l.video_url
    })


@app.get("/api/lessons/<int:lesson_id>/exercises")
def get_lesson_exercises(lesson_id):
    exercises = Exercise.query.filter_by(lesson_id=lesson_id).all()
    result = []
    for e in exercises:
        choices = Choice.query.filter_by(exercise_id=e.id).all()
        result.append({
            "id": e.id,
            "prompt": e.prompt,
            "choices": [{"id": ch.id, "text": ch.text} for ch in choices]
        })
    return jsonify(result)


@app.post("/api/exercises/<int:exercise_id>/submit")
@jwt_required()
def submit_exercise(exercise_id):
    data = request.get_json() or {}
    choice_id = data.get("choice_id")
    if not choice_id:
        return jsonify({"error": "choice_id is required"}), 400

    e = Exercise.query.get_or_404(exercise_id)
    correct = int(choice_id) == int(e.correct_choice_id)

    user_id = get_jwt_identity()
    submission = Submission(user_id=user_id, exercise_id=exercise_id, choice_id=choice_id, correct=correct)
    db.session.add(submission)
    db.session.commit()

    # Mark lesson progress if all exercises in lesson are correct
    lesson_exercises = Exercise.query.filter_by(lesson_id=e.lesson_id).all()
    lesson_exercise_ids = [le.id for le in lesson_exercises]
    submissions = Submission.query.filter(
        Submission.user_id == user_id,
        Submission.exercise_id.in_(lesson_exercise_ids),
        Submission.correct.is_(True)
    ).all()

    if len(submissions) >= len(lesson_exercises):
        prog = Progress.query.filter_by(user_id=user_id, lesson_id=e.lesson_id).first()
        if not prog:
            prog = Progress(user_id=user_id, lesson_id=e.lesson_id, completed=True)
            db.session.add(prog)
        else:
            prog.completed = True
        db.session.commit()

    return jsonify({"correct": correct})


@app.get("/api/me/progress")
@jwt_required()
def my_progress():
    user_id = get_jwt_identity()
    progresses = Progress.query.filter_by(user_id=user_id).all()
    return jsonify([{"lesson_id": p.lesson_id, "completed": p.completed} for p in progresses])


if __name__ == "__main__":
    with app.app_context():
        db.create_all()
        seed_data()
    app.run(host="0.0.0.0", port=8000, debug=True)