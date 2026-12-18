# Daily rewards

Authenticated API users can claim exactly 10 credits once per UTC calendar day. The server uses a user/day key and persists claims in the JSON store. Local fallback mode uses a per-browser local-storage date. Mongo-backed uniqueness and cross-process atomicity are not implemented.

