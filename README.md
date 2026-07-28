# SuperTokens Phone + Password Reset Examples

Two standalone React and Express examples use the EmailPassword recipe's opaque `email` identifier to store a canonical E.164 phone number.

## Examples

### OTP password reset

`otp-password-reset/` verifies phone possession with a Passwordless SMS code. The backend uses `Passwordless.checkCode`, so recovery does not create a Passwordless user or session. After verification it creates an official EmailPassword reset token and the frontend submits the new password through `EmailPassword.submitNewPassword`.

The OTP-to-reset-token transition requires shared challenge state. The example includes a bounded in-memory implementation for local development. Replace it with Redis or another shared TTL store with atomic claim/release/delete operations in production.

### Link password reset

`link-password-reset/` calls `EmailPassword.createResetPasswordLink` and sends that link by SMS. SuperTokens Core owns the single-use token, so the application needs no reset-state persistence.

## Run

These examples link to the local `supertokens-node` and `supertokens-web-js` repositories. Start SuperTokens Core at `http://localhost:3567`, then install dependencies:

Build those sibling SDK checkouts first if their generated package entrypoints are not current.

```sh
npm install
```

Run either example:

```sh
npm run dev:otp
npm run dev:link
```

OTP uses frontend/backend ports `3000`/`3001`. Link uses `3002`/`3003`.

Each backend prints development SMS messages to its console. Production startup rejects console SMS delivery; replace the adapter with Twilio, SNS, or another provider.

The examples demonstrate password recovery, not verified enrollment. A production signup flow must verify phone ownership before creating the EmailPassword user to prevent phone-number squatting.

## Verify

```sh
npm test
npm run build
```

Both backends keep the public EmailPassword token-generation endpoint disabled. They leave the token-consumption endpoint enabled, apply the configured password policy, and revoke existing sessions after a successful reset.
