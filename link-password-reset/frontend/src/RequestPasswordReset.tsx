import { FormEvent, useState } from "react";
import { normalisePhoneNumber, validatePhoneNumber } from "./phone";
import { apiDomain } from "./supertokens";

export default function RequestPasswordReset({ onBack }: { onBack: () => void }) {
    const [phoneNumber, setPhoneNumber] = useState("");
    const [message, setMessage] = useState<string>();
    const [pending, setPending] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const error = validatePhoneNumber(phoneNumber);
        if (error !== undefined) return setMessage(error);
        setPending(true);
        try {
            const response = await fetch(`${apiDomain}/api/password-reset/start`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ phoneNumber: normalisePhoneNumber(phoneNumber) }),
            });
            const result = await response.json() as { status: string; message?: string };
            setMessage(result.status === "OK" ? "If an account exists, a reset link has been sent by SMS." : result.message);
        } catch { setMessage("Unable to reach the authentication service."); } finally { setPending(false); }
    }

    return <section className="card"><p className="eyebrow">Core-managed reset token</p><h1>Reset password</h1><form onSubmit={submit}><p className="intro">We will send a single-use password reset link by SMS.</p><label htmlFor="reset-phone">Phone number</label><input id="reset-phone" type="tel" autoComplete="tel" placeholder="+65 9123 4567" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} /><button disabled={pending}>Send reset link</button></form>{message !== undefined && <p className="notice" role="status">{message}</p>}<button className="link-button" onClick={onBack}>Back to sign in</button></section>;
}
