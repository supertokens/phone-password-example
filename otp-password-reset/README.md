# OTP Password Reset

The frontend runs on port `3000`; the backend runs on `3001`.

1. Copy each `.env.example` to `.env` in its frontend/backend folder if customization is needed.
2. Run `npm run dev:otp` from the repository root.
3. Create an account, choose **Forgot password?**, and read the OTP from the backend console.

The backend stores opaque challenge IDs in `ChallengeStore`. `InMemoryChallengeStore` is for local development only. A production implementation must use shared TTL storage and make `claim` atomic across API instances.

Public Passwordless APIs are disabled. The backend calls `createCode`, `checkCode`, and `revokeCode` directly, then creates an EmailPassword reset token. `checkCode` does not create a Passwordless identity.
