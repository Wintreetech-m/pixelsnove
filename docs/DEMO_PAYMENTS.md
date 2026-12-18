# Demo payments

The current checkout is explicitly simulated and has completed, failed and cancelled outcomes. The API creates a pending payment associated with the authenticated user and only adds credits once when the payment is finalized as completed. This is not a real payment integration and JSON persistence does not provide transactional guarantees under concurrency.

