# Link Password Reset

The frontend runs on port `3002`; the backend runs on `3003`.

1. Copy each `.env.example` to `.env` in its frontend/backend folder if customization is needed.
2. Run `npm run dev:link` from the repository root.
3. Create an account, choose **Forgot password?**, and open the reset URL printed by the backend console.

The backend calls `EmailPassword.createResetPasswordLink` and sends the result over SMS. SuperTokens Core stores and consumes the reset token, so this example has no application reset-state persistence.

Production hosting must route `/auth/reset-password` to the frontend's `index.html`. The frontend captures the reset token and immediately removes the query string from the visible URL. Avoid analytics and third-party scripts on the reset page.
