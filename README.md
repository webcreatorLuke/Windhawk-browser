# Windhawk

Windhawk is a web browser made for Velotic Studios LLC. It has tabs, bookmarks and a start page with your own shortcuts.

There are two ways to use it:

- **Desktop app.** This is the real thing, and websites open normally.
- **Web version.** Try it at https://webcreatorluke.github.io/Windhawk-browser/. Some sites don't allow other pages to show them, so they won't load here. YouTube videos play through YouTube's embedded player.

## Features

- Ad and tracker blocking with a counter (basic list, desktop app)
- Page load speed meter
- Command bar (Cmd+K or Ctrl+K)
- School, Work and Games workspaces
- 25-minute focus mode (desktop app)
- Split view
- Sleeping tabs after 15 minutes unused

## Installing it

Pick your system below. You'll need Node.js once, then download Windhawk and start it.

### Mac

Open Terminal. Check for Node.js with `node -v`. If you get "command not found", install [Homebrew](https://brew.sh), then run `brew install node`.

```bash
cd ~/Downloads
curl -L https://github.com/webcreatorluke/Windhawk-browser/archive/refs/heads/main.zip -o windhawk.zip
unzip windhawk.zip
cd Windhawk-browser-main
npm install
npm start
```

### Windows

Open Command Prompt. If `node -v` doesn't show a version, run this, then close Command Prompt and open it again:

```bat
winget install OpenJS.NodeJS.LTS
```

Then:

```bat
cd %USERPROFILE%\Downloads
curl -L https://github.com/webcreatorluke/Windhawk-browser/archive/refs/heads/main.zip -o windhawk.zip
tar -xf windhawk.zip
cd Windhawk-browser-main
npm install
npm start
```

### Linux

These commands are for Ubuntu, Debian and Mint. On other distros, install `curl` and `unzip` with your own package manager.

```bash
sudo apt update
sudo apt install -y curl unzip
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
```

Close the terminal, open a new one, then:

```bash
nvm install --lts
cd ~/Downloads
curl -L https://github.com/webcreatorluke/Windhawk-browser/archive/refs/heads/main.zip -o windhawk.zip
unzip windhawk.zip
cd Windhawk-browser-main
npm install
npm start
```

If you see an error about the "SUID sandbox helper", run these and start it again:

```bash
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
npm start
```

### Starting it again

Go back into the folder and run `npm start`. On Mac and Linux that's `cd ~/Downloads/Windhawk-browser-main`, and on Windows it's `cd %USERPROFILE%\Downloads\Windhawk-browser-main`.

Keep the terminal open while you're browsing. Press Ctrl+C there when you want to quit.

## Shortcuts (desktop app)

On Windows and Linux, use Ctrl wherever it says Cmd. Back and forward are Alt+Left and Alt+Right.

| What it does | Keys |
| --- | --- |
| New tab | Cmd+T |
| Close tab | Cmd+W |
| Jump to the address bar | Cmd+L |
| Reload | Cmd+R |
| Back / forward | Cmd+Left / Cmd+Right |
| Switch tabs | Ctrl+Tab |

## If something goes wrong

- **`npm: command not found`** means Node.js isn't installed yet, or you need to close Terminal and open it again.
- **`Could not read package.json`** means you're in the wrong folder. Go into the `Windhawk-browser-main` folder first.

---

© 2026 Velotic Studios LLC. All rights reserved.
