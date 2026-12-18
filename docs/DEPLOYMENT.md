# Deployment notes

The project runs locally with Node.js and npm using `npm install` then `npm run dev`; Vite serves on port 5173 and Express on port 4000. The client can be built with `npm run build --workspace client`.

Production deployment is not ready: API handlers still use a local JSON file; configure MongoDB persistence and transactions first. Set a strong unique `JWT_SECRET`, production `CLIENT_ORIGIN`, API base URL and administrator credentials through the host environment. Serve client and API over HTTPS. Demo checkout must not be represented as real payment. Domain DNS is managed outside this repository.
