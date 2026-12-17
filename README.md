# Liquid Glass Authentication

A standalone, responsive HTML/CSS/JavaScript authentication UI inspired by the provided liquid-glass login video. No package installation, framework, external font service, or CDN is required.

## Screenshots

### Login Screen

![Liquid Glass Login Screen](screenshots/login-preview.jpeg)

### Signup Screen

![Liquid Glass Signup Screen](screenshots/signup-preview.jpeg)

## Live Demo

[View Live Website](https://sharibtanweer.github.io/Liquid-Glass-Auth/)

## Run

1. Extract the ZIP.
2. Open `index.html` in a modern browser.
3. On each full page load, watch the background, glass frame, inner pane and content appear in sequence over approximately 1.7 seconds.
4. Click **Create an account** or **Log in** to switch between the sliding glass layouts.

### Entrance animation (V2)
The startup sequence begins after the background loads. The glass shell expands first, the dark inner pane sweeps in, and the brand, story and login form fade into view. It automatically replays on full refresh. Users who enable reduced motion in their OS/browser get the normal UI without the entrance. Adjust the animation durations and delays in the **Page-load choreography** section of `style.css`.

For development you can optionally run `python -m http.server 8080` in this directory and open http://localhost:8080.

## Included
- Frosted glass shell, glowing beveled borders, reflected light and backdrop blur
- Animated welcome/registration panels and responsive mobile layout
- Login, show/hide password, remember checkbox, forgot-password modal
- Registration with country code, phone, name, username, password validation and profile step
- Loading indicators and a Google button
- Keyboard navigation, reduced-motion support, and accessible fields/status feedback
- Local background image cropped from the submitted video; no video playback required

## File structure
- `index.html`: markup and editable text
- `style.css`: all styling, transitions, responsive sizing
- `script.js`: interactions, form checks, loading states, API integration
- `config.js`: optional authentication endpoint URLs
- `assets/panorama.jpg`: supplied scenic backdrop

## Authentication integration
The template is a **front-end demo by default**. It does not authenticate users, send email, sign in with Google, store credentials, or create real accounts. Demo submissions clearly say so. Your backend must implement authentication, secure sessions, CSRF controls, rate limiting, validation, password hashing and email verification. Never put secrets in JavaScript.

Set your own endpoint URLs in `config.js`. The script sends POST JSON with same-origin credentials. It expects an HTTP success response with JSON such as `{"success":true,"message":"Signed in"}`. Error responses can include `{"success":false,"message":"Try again"}`. Add your backend's required CSRF mechanism before deploying.
- loginUrl: `identifier`, `password`, `remember`
- signupUrl: `phone`, `fullName`, `username`, `password`, `email`
- resetUrl: `email`
- googleUrl: server-initiated OAuth route (not the OAuth client secret); your server handles state, callback and sessions.
- successUrl: optional post-login redirect.

Replace the demo privacy and terms with your approved policies. Replace the scenic photo with an image you own or are licensed to use before public distribution if you do not have rights to the source video artwork.
