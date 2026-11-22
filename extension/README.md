# MENA AI WhatsApp Reply Extension

The extension reads the latest incoming message in the open WhatsApp Web chat, asks the signed-in MENA AI app for reply suggestions, and lets the owner copy or insert a chosen draft. It does not send messages automatically.

## Install for local development

1. Start the MENA AI website locally.
2. In this directory, run `npm install` once and then `npm run build`.
3. In Chrome, open `chrome://extensions`, enable Developer mode, and choose **Load unpacked**.
4. Select the generated `build/chrome-mv3-prod` directory.
5. Open the extension popup, leave the local server URL or enter your deployed HTTPS URL, then choose **Test Connection**.
6. Allow access to that specific MENA AI server when Chrome asks. Sign in to that same server in Chrome, then open WhatsApp Web and use **Suggest Reply**.

HTTP is accepted only for localhost development. A deployed server must use HTTPS. The extension requests optional access to the configured server only when the owner tests the connection; that permission is needed for the extension to call the MENA AI API. A demo-mode response is labeled as demo and does not count as an authenticated connection.

## Production build

Run `npm run build` and load or package the generated Chrome build from `build/chrome-mv3-prod`.
