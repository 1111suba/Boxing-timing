# Ringtime — Boxing Timing

A lightweight, responsive 2D HTML5 Canvas boxing reflex game built with HTML, CSS, and vanilla JavaScript. No build step or package dependencies are required.

## Play locally

Open `index.html` in a modern browser, or serve the project directory with any static web server:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Controls

The same controls are used throughout both levels:

- **`B` / `A` / `←`** (or **Block** button) — Raise your guard and perform a timed block (`+25` pts, opens counter window).
- **`S` / `↓`** — **Slip** / dodge an incoming punch (`+40` pts, opens counter window).
- **`SPACE` / `D` / `→`** (or **Counter** button / click arena) — **Normal Counter Attack** (`+100` pts + streak bonus) during the opponent's recovery window.
- **`H` / `E`** — **Heavy Counter Attack** (`+175` pts + streak bonus) during the opponent's recovery window.

## How to play

1. On the start screen, choose **Start Level 1** or **Start Level 2**.
2. Wait for the **3 · 2 · 1** pre-round countdown to finish.
3. Watch for the opponent's **preparation telegraph** (red pulsing ring around the glove, **`!`** warning badge, and **`INCOMING`** banner).
4. Press **`B`** right as the attack arrives to land a **timed block** (`+25` pts) and open the opponent's recovery window.
5. Press **`SPACE`** while **`OPEN! PRESS [SPACE] TO COUNTER`** is shown to land a **counter** (`+100` pts + streak bonus).
6. After the 45-second round, the result screen displays **Final Score**, **Accuracy**, **Perfect Hits**, and **Max Combo**, along with **Next Level**, **Rematch**, and **Choose Level**.

## Levels

- **Level 1**: Beginner-friendly timing windows, predictable attack speed, and `>= 50%` accuracy required to win.
- **Level 2**: Faster attacks, tighter block/counter windows, shifting ring ropes, final-10-second countdown pressure, and `>= 60%` accuracy required to win.

Your personal best is saved in the browser's local storage.

## Deploy to GitHub Pages

1. Push the project to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the branch and `/ (root)` folder, then save.

GitHub Pages will publish `index.html` and the referenced static assets directly; no compilation or workflow configuration is needed.
