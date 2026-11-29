const title = 'Every Last Grain';
const gameUrl = 'https://s.templeofthejackal.com/games/every-last-grain/';
const gameSlot = document.querySelector('#game-slot');
const play = document.querySelector('#play-button');
const reload = document.querySelector('#reload-button');
const fullscreen = document.querySelector('#fullscreen-button');
const stage = document.querySelector('#stage');
const status = document.querySelector('#game-status');
let loadingTimeout;

function openGame() {
  const frame = document.createElement('iframe');
  frame.src = gameUrl;
  frame.title = `${title} browser game`;
  frame.allow = 'autoplay; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';

  clearTimeout(loadingTimeout);
  status.textContent = 'Opening the game. The first download can take a moment.';
  loadingTimeout = setTimeout(() => {
    if (frame.isConnected) status.textContent = 'The player is taking longer than expected. See Loading Help or select Reload game.';
  }, 30000);
  frame.addEventListener('load', () => {
    if (!frame.isConnected) return;
    clearTimeout(loadingTimeout);
    status.textContent = 'Wait for the game’s title screen, then click inside to start.';
  }, { once: true });
  gameSlot.replaceChildren(frame);
  document.querySelector('#cover').hidden = true;
  reload.disabled = false;
  fullscreen.disabled = !stage.requestFullscreen;
  frame.focus();
}

if (play) {
  play.addEventListener('click', openGame);
  reload.addEventListener('click', openGame);
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === stage) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      status.textContent = 'Fullscreen is unavailable here. Try the game’s own fullscreen control.';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement === stage ? 'Exit fullscreen' : 'Enter fullscreen';
    fullscreen.title = label;
    fullscreen.setAttribute('aria-label', label);
  });
}

const videoEmbeds = {
  youtube: ['https://www.youtube-nocookie.com/embed/-3oVi87R37w', 'YouTube video'],
  instagram: ['https://www.instagram.com/reel/DgOdNp7tstr/embed/', 'Instagram Reel'],
};
for (const button of document.querySelectorAll('[data-video]')) {
  button.addEventListener('click', () => {
    const [url, name] = videoEmbeds[button.dataset.video];
    const player = button.parentElement;
    const frame = document.createElement('iframe');
    frame.src = url;
    frame.title = name;
    frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    player.replaceChildren(frame);
    frame.focus();
  });
}

const photoDialog = document.querySelector('#photo-dialog');
for (const button of document.querySelectorAll('[data-photo]')) {
  button.addEventListener('click', () => {
    const full = photoDialog.querySelector('img');
    full.alt = button.querySelector('img').alt;
    full.src = button.dataset.photo;
    photoDialog.showModal();
  });
}

let installPrompt;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
});
const installButton = document.querySelector('#install-button');
installButton.addEventListener('click', async () => {
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = undefined;
    await prompt.prompt();
  } else {
    document.querySelector('#install-dialog').showModal();
  }
});
window.addEventListener('appinstalled', () => { installPrompt = undefined; installButton.hidden = true; });
if (window.matchMedia('(display-mode: standalone)').matches) installButton.hidden = true;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

if (location.hostname === 'everylastgraingame.online') {
  const analytics = document.createElement('script');
  analytics.src = 'https://data.1back.link/js/app.js';
  analytics.defer = true;
  analytics.dataset.domain = 'everylastgraingame.online';
  analytics.dataset.api = 'https://data.1back.link/api/send';
  document.head.append(analytics);
}
