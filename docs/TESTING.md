# Testing

Run `npm run test --workspace client` for the Node built-in suite covering game rules, puzzle generation, guide coverage, and level completion. Run `npm run build --workspace client` to build the Vite client.

The repository has no Playwright dependency or browser harness. For a local browser check, open each game as a guest, read its guide, complete a level, and confirm that the scene remains paused until **Next level** is selected. Check Pricing as a guest, then verify that the account form returns to simulated checkout.

