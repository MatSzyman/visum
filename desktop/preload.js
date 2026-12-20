// Jedyne, co strona pulpitu dostaje od aplikacji: minimalizuj, zamknij i zmień rozmiar okna (w procentach).
// Obecność window.kameraDesktop włącza w pulpicie wygląd „okna bez ramki” (public/css/desk.css, html.in-app).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kameraDesktop', {
  minimize: () => ipcRenderer.send('kamera:minimize'),
  close: () => ipcRenderer.send('kamera:close'),
  setScale: (percent) => ipcRenderer.send('kamera:scale', Number(percent)),
  defaultScale: 80,
});
