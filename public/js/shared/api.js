// Nagłówek aplikacji wymagany przez serwer przy akcjach na dysku (/upload, /choose-folder, /open-folder).
// Obca strona otwarta w przeglądarce nie może go dodać, więc nie wywoła tych akcji.
export const APP_HEADERS = { 'X-Kamera-Zdalna': '1' };

export const postAction = (path) => fetch(path, { method: 'POST', headers: APP_HEADERS });
