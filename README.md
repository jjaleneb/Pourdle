# Pourdle

A Wordle-style browser game for guessing specific alcoholic drinks, like Malibu Peach or Crown Apple.

## How to play

Pick any drink from the list. You get 8 guesses.

**The name** lights up like Wordle:
- 🟩 green: a whole word in the same spot, or a letter in the right spot
- 🟦 blue: a whole word that's in the answer, but in a different spot
- 🟨 yellow: a letter that's in the answer, but in the wrong spot
- ⬜ gray: not in the answer

**Type, brand, flavor and ABV** turn green when they match the answer. ABV arrows point toward the answer's strength.

After 4 guesses you can use one hint per round. It tells you what the drink is commonly used for.

## Modes

- **Daily pour:** the same drink for everyone each day. Progress and stats are saved in your browser.
- **Practice:** a new random drink every time.

## Running it

Open `index.html` in a browser. No build step is needed.

## Files

- `index.html`: page layout
- `css/style.css`: styling
- `img/glass.webp`: martini glass in the logo
- `js/drinks.js`: the drink list (name, brand, type, flavor, ABV, country, hint)
- `js/game.js`: game logic

ABV is for the usual US bottle or can and can differ by market. For adults 21+.
