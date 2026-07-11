import React, { useEffect, useRef, useState } from "react";

const API_BASE = "http://localhost:5001/api";
const TURN_SECONDS = 15;

async function postJson(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

export default function App() {
  const [countries, setCountries] = useState([]);
  const [difficulty, setDifficulty] = useState("easy");
  const [chain, setChain] = useState([]); // [{ country, by: 'you' | 'ai' }]
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle"); // idle | playing | won | lost
  const [timeLeft, setTimeLeft] = useState(TURN_SECONDS);
  const [thinking, setThinking] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    fetch(`${API_BASE}/countries`).then((r) => r.json()).then(setCountries);
  }, []);

  useEffect(() => {
    if (status !== "playing" || thinking) return;
    if (timeLeft <= 0) {
      setStatus("lost");
      setError("Time's up.");
      return;
    }
    timerRef.current = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timerRef.current);
  }, [timeLeft, status, thinking]);

  const startGame = () => {
    if (countries.length === 0) return;
    const first = countries[Math.floor(Math.random() * countries.length)];
    setChain([{ country: first, by: "ai" }]);
    setStatus("playing");
    setTimeLeft(TURN_SECONDS);
    setError("");
    setInput("");
  };

  const usedList = () => chain.map((c) => c.country);
  const lastCountry = () => chain[chain.length - 1]?.country || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status !== "playing" || !input.trim()) return;
    setError("");

    const result = await postJson("/move", {
      country: input.trim(),
      previous: lastCountry(),
      used: usedList(),
    });

    if (!result.valid) {
      setError(result.reason || "Invalid move");
      return;
    }

    const newChain = [...chain, { country: result.country, by: "you" }];
    setChain(newChain);
    setInput("");
    setThinking(true);

    const aiResult = await postJson("/ai-move", {
      previous: result.country,
      used: newChain.map((c) => c.country),
      difficulty,
    });

    setTimeout(() => {
      if (!aiResult.move_available) {
        setStatus("won");
        setThinking(false);
        return;
      }
      setChain((prev) => [...prev, { country: aiResult.country, by: "ai" }]);
      setTimeLeft(TURN_SECONDS);
      setThinking(false);
    }, 600);
  };

  return (
    <div className="app">
      <h1>Atlas</h1>
      <p className="tagline">Name a country starting with the last letter of the one before it.</p>

      {status === "idle" && (
        <div className="start-panel">
          <label>Difficulty</label>
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="easy">Easy</option>
            <option value="hard">Hard</option>
          </select>
          <button onClick={startGame} disabled={countries.length === 0}>
            Play vs AI
          </button>
        </div>
      )}

      {status !== "idle" && (
        <>
          <div className="hud">
            <span className={`timer ${timeLeft <= 5 ? "danger" : ""}`}>{timeLeft}s</span>
            <span>Chain length: {chain.length}</span>
          </div>

          <div className="chain">
            {chain.map((c, i) => (
              <div key={i} className={`chain-item ${c.by}`}>
                {c.country}
              </div>
            ))}
            {thinking && <div className="chain-item ai thinking">AI is thinking…</div>}
          </div>

          {status === "playing" && (
            <form onSubmit={handleSubmit} className="move-form">
              <input
                autoFocus
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Starts with "${lastCountry()?.slice(-1).toUpperCase()}"`}
                disabled={thinking}
              />
              <button type="submit" disabled={thinking}>Submit</button>
            </form>
          )}

          {error && <p className="error">{error}</p>}

          {status === "won" && <p className="result win">You won — the AI ran out of moves.</p>}
          {status === "lost" && <p className="result lose">Game over.</p>}

          {status !== "playing" && (
            <button onClick={startGame} className="again-btn">Play again</button>
          )}
        </>
      )}
    </div>
  );
}
