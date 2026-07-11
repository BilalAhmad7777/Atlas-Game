# Atlas

Web-based version of the country name chain game — say a country, the next player has to name one starting with the last letter of yours. No repeats.

Currently: single-player vs AI, with real country validation (not a hardcoded list check — actual letter-chain and duplicate logic) and two difficulty levels.

## Stack
- Backend: Flask (Python)
- Frontend: React
- Country data: static dataset for now, may move to a live API later

## Running it

Backend:
```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python app.py
```
Runs on `http://localhost:5001`.

Frontend:
```bash
cd frontend
npm install
npm start
```
Runs on `http://localhost:3000`.

## Built so far
- [x] Country validation against a real dataset
- [x] Duplicate-country prevention
- [x] Letter-chain rule enforcement (last letter → next first letter)
- [x] Single-player mode vs AI (easy / hard difficulty)
- [x] Turn timer
- [x] AI opponent that avoids obvious dead ends on hard mode

## Planned
- [ ] Multiplayer rooms (WebSockets)
- [ ] User accounts + auth
- [ ] Match history & win/loss stats
- [ ] Leaderboard / global rankings
- [ ] Game modes: Timed, Hardcore (no repeats across games), Classic
- [ ] In-game chat
- [ ] Global matchmaking
- [ ] Achievements/badges
- [ ] Admin panel
- [ ] Mobile-responsive polish

## Notes to self
- AI "hard mode" currently just looks one move ahead when picking a country (checks how many replies would still be available). Could go deeper later but it's already noticeably harder to beat.
- Country list is static JSON right now — fine for single-player, will need a proper source of truth once multiplayer validation matters across many concurrent games.
# Atlas-Game-Project
