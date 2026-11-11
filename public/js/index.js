// Strona wyboru roli: podświetl wariant pasujący do urządzenia.
const isPhone = /iPhone|iPad|Android/i.test(navigator.userAgent);
document.getElementById(isPhone ? 'phoneChoice' : 'deskChoice').classList.add('suggested');
