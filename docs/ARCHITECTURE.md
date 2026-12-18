# Architecture

The client is React 18 with Vite and React Router. `AppComplete.jsx` contains page routing and page components. `platform.js` wraps REST calls and uses browser local storage only when the API is offline. The six game routes lazy-load `ArcadeGame.jsx`; Phaser creates only the selected scene and destroys it on unmount. Game maps live in `client/public/game-art`.

The server is Express. REST routes are in `server/src/routes/api.js`; authentication is a signed bearer token and passwords are scrypt-hashed. Signed-in game results include a compact final state snapshot, but the client does not restore it. Despite the Mongoose connection and model files, the active route data source is `server/src/services/memoryStore.js` and a local JSON file. This is development persistence, not a multi-process production database.

