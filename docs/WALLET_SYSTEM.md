# Wallet system status

The Express API stores integer credit balances on user records and writes transactions for daily rewards, selected achievements, store purchases and demo payments. Credit purchases in the cosmetics store check balance and ownership server-side. Game play does not currently debit credits. JSON-store mutations are not atomic across concurrent processes; migrate these operations to MongoDB transactions before production.

