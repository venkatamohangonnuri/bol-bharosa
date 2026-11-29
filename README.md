# Bol-Bharosa: Voice Scam Shield for India

Wispr x Scaler Hackathon, Round 2 prototype (theme: voice-first India).

A voice-first web app for people with low digital literacy (seniors, homemakers, kirana shopkeepers, farmers). Speak in Telugu, Hindi, Tamil or English and get a spoken answer.

## Run it

```bash
git clone <this-repo-url>
cd bol-bharosa
docker compose up
```

Open http://localhost:3000 in Chrome (Android or desktop). No extra steps are needed.

### Optional: turn on the AI
Without a key the app works in rule-based mode (scam check by keywords, simple ledger parsing). For the full AI experience (smarter scam explanations in the user's language, ledger parsing, crop photo advice):

```bash
cp .env.example .env      # then put your free Gemini key in .env
docker compose up --build
```

The key stays on the server (`server.js` proxies `/api/ai`); it is never sent to the browser.

## Features
1. **Scam check** (main): speak or paste a suspicious call/message, get Scam / Suspicious / Safe with next steps (don't share OTP, block the number, report on 1930), read aloud. Role-aware tips for shopkeepers and farmers, "I already shared OTP or money" steps, WhatsApp family alert, history.
2. **Khata**: "Ramesh ki 200 baaki", "Ramesh 100 ichadu", "Ramesh ki entha baaki?" updates a voice ledger, with WhatsApp share.
3. **Crop help**: add a crop photo, ask by voice, get a spoken answer in your language (needs the AI key).

## Handling noise, accents and mixed languages
Live transcript is always shown and editable; unclear scam text is answered "Suspicious", never "Safe"; the ledger never guesses an amount; mic blocked falls back to typing; AI unavailable falls back to rules.

## Tech
Static HTML/JS (Web Speech API for voice), a dependency-free Node.js server, Docker Compose. Data is stored in the browser (localStorage). Voice input works best in Chrome.

## Limits
A prototype. Scam verdicts and crop advice are guidance, not a replacement for the bank, police or an agriculture officer.
