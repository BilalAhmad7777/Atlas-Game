import json
import random
import os
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(BASE_DIR, "countries.json")) as f:
    COUNTRIES = json.load(f)

COUNTRY_LOOKUP = {c.lower(): c for c in COUNTRIES}

# some country names end in letters that almost nothing starts with (x, q, etc).
# these are the ones worth knowing about when picking an AI move so it doesn't
# paint itself into a corner.
DEAD_END_LETTERS = {"x", "q"}


def starting_letter(name):
    return name.strip()[0].lower()


def ending_letter(name):
    return name.strip()[-1].lower()


def find_candidates(last_letter, used_lower):
    return [c for c in COUNTRIES if starting_letter(c) == last_letter and c.lower() not in used_lower]


@app.route("/api/countries", methods=["GET"])
def get_countries():
    return jsonify(COUNTRIES)


@app.route("/api/move", methods=["POST"])
def play_move():
    """
    Validates a player's move.
    body: { "country": str, "previous": str | null, "used": [str] }
    """
    data = request.get_json() or {}
    country_input = (data.get("country") or "").strip()
    previous = data.get("previous")
    used = data.get("used", [])
    used_lower = {u.lower() for u in used}

    if not country_input:
        return jsonify({"valid": False, "reason": "Enter a country name"}), 400

    match = COUNTRY_LOOKUP.get(country_input.lower())
    if not match:
        return jsonify({"valid": False, "reason": "Not a recognized country"}), 200

    if match.lower() in used_lower:
        return jsonify({"valid": False, "reason": "Already used"}), 200

    if previous:
        expected_letter = ending_letter(previous)
        if starting_letter(match) != expected_letter:
            return jsonify({
                "valid": False,
                "reason": f"Must start with '{expected_letter.upper()}'",
            }), 200

    return jsonify({"valid": True, "country": match})


@app.route("/api/ai-move", methods=["POST"])
def ai_move():
    """
    Picks the AI's next country.
    body: { "previous": str, "used": [str], "difficulty": "easy" | "hard" }
    """
    data = request.get_json() or {}
    previous = data.get("previous")
    used = data.get("used", [])
    difficulty = data.get("difficulty", "easy")
    used_lower = {u.lower() for u in used}

    if not previous:
        return jsonify({"error": "previous country required"}), 400

    last_letter = ending_letter(previous)
    candidates = find_candidates(last_letter, used_lower)

    if not candidates:
        return jsonify({"move_available": False})

    if difficulty == "hard":
        # prefer a country whose own ending letter still has candidates left,
        # so the AI doesn't hand the player an easy dead end on purpose
        scored = []
        for c in candidates:
            next_letter = ending_letter(c)
            remaining = len(find_candidates(next_letter, used_lower | {c.lower()}))
            scored.append((remaining, c))
        scored.sort(key=lambda x: x[0], reverse=True)
        choice = scored[0][1]
    else:
        choice = random.choice(candidates)

    return jsonify({"move_available": True, "country": choice})


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "country_count": len(COUNTRIES)})


if __name__ == "__main__":
    app.run(debug=True, port=5001)
