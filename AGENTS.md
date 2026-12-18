# Repository working rules

- Preserve the existing React/Vite, Phaser 3 and Express stack unless a concrete defect requires a change.
- Keep the six official game slugs and keep every game guest-playable.
- Game scenes are lazy loaded; destroy Phaser instances when a game page unmounts.
- Keep game logic deterministic where possible and add executable tests for new mechanics.
- Do not describe a game or platform feature as complete without runtime evidence. Keep `IMPLEMENTATION_AUDIT.md` and `IMPLEMENTATION_STATUS.md` current.
- Never write real payment credentials or secrets into source control. Demo checkout must remain visibly simulated until a payment provider is authorized and integrated.
- API handlers currently use `server/src/services/memoryStore.js`; do not treat the Mongoose models as active persistence.

