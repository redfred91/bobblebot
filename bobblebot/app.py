import os, json
from flask import Flask, request, render_template, jsonify
import requests

app = Flask(__name__)

OPENAI_BASE = os.getenv("OPENAI_BASE", "http://127.0.0.1:8080")
MODEL = os.getenv("MODEL", "mlx-community/Mistral-7B-Instruct-v0.3-4bit")
TIMEOUT = float(os.getenv("TIMEOUT", "120"))

def clamp01(x: float) -> float:
    return max(0.0, min(1.0, float(x)))

def _parse_temp(env_val: str, fallback: float = 0.3) -> float:
    try:
        return clamp01(float(env_val))
    except Exception:
        return fallback

DEFAULT_TEMP = _parse_temp(os.getenv("OPENAI_TEMPERATURE", "0.3"))

@app.route("/")
def index():
    return render_template("index.html", model=MODEL)

@app.post("/chat")
def chat():
    data = request.get_json(force=True)
    user_msg = data.get("message", "").strip()

    if not user_msg:
        return jsonify({"error": "Empty prompt"}), 400
    
    #Lock temperature on the server
    temperature = clamp01(DEFAULT_TEMP) 
    
    try:
        r = requests.post(
            f"{OPENAI_BASE}/v1/chat/completions",
            json={
                "model": MODEL,
                "messages": [{"role": "user", "content": user_msg}],
                "temperature": temperature,
                "stream": False  # keep simple; we add client-side typing animation
            },
            timeout=TIMEOUT,
        )
        r.raise_for_status()
        payload = r.json()
        content = payload["choices"][0]["message"]["content"]
        return jsonify({"reply": content})
    except requests.HTTPError as e:
        return jsonify({"error": f"Upstream error: {e.response.text}"}), 502
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    # For local dev; behind a reverse proxy in prod
    app.run(host="0.0.0.0", port=5001, debug=True)
