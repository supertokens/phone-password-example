import { FormEvent, useState } from "react";
import EmailPassword from "supertokens-web-js/recipe/emailpassword";
import { apiDomain } from "./supertokens";
import { normalisePhoneNumber, validatePhoneNumber } from "./phone";

type Stage = "phone" | "code" | "password" | "complete";

export default function ResetPassword({ onBack }: { onBack: () => void }) {
    const [stage, setStage] = useState<Stage>("phone");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const [requestId, setRequestId] = useState("");
    const [resetToken, setResetToken] = useState("");
    const [tenantId, setTenantId] = useState("public");
    const [message, setMessage] = useState<string>();
    const [pending, setPending] = useState(false);

    async function start(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const error = validatePhoneNumber(phoneNumber);
        if (error !== undefined) return setMessage(error);
        await run(async () => {
            const result = await post<{ status: string; requestId?: string; message?: string }>("/api/password-reset/start", {
                phoneNumber: normalisePhoneNumber(phoneNumber),
            });
            if (result.status !== "OK" || result.requestId === undefined) return setMessage(result.message ?? "Unable to send the code.");
            setRequestId(result.requestId);
            setMessage("If an account exists, an SMS code has been sent.");
            setStage("code");
        });
    }

    async function verify(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (code.trim() === "") return setMessage("Enter the SMS code.");
        await run(async () => {
            const result = await post<{ status: string; resetToken?: string; tenantId?: string; message?: string }>(
                "/api/password-reset/verify",
                { requestId, code: code.trim() }
            );
            if (result.status !== "OK" || result.resetToken === undefined) return setMessage(result.message ?? "The code is invalid or expired.");
            setResetToken(result.resetToken);
            setTenantId(result.tenantId ?? "public");
            setStage("password");
        });
    }

    async function complete(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (password === "") return setMessage("Enter a new password.");
        await run(async () => {
            const result = await EmailPassword.submitNewPassword({
                formFields: [{ id: "password", value: password }],
                userContext: { passwordResetToken: resetToken, tenantId },
            });
            if (result.status === "FIELD_ERROR") return setMessage(result.formFields[0]?.error ?? "The password is invalid.");
            if (result.status === "RESET_PASSWORD_INVALID_TOKEN_ERROR") return setMessage("The reset request is invalid or expired.");
            setPassword("");
            setStage("complete");
        });
    }

    async function run(action: () => Promise<void>) {
        setPending(true);
        setMessage(undefined);
        try { await action(); } catch { setMessage("Unable to reach the authentication service."); } finally { setPending(false); }
    }

    return (
        <section className="card" aria-labelledby="reset-heading">
            <p className="eyebrow">Passwordless OTP verification</p>
            <h1 id="reset-heading">Reset password</h1>
            {stage === "phone" && <form onSubmit={start}><p className="intro">Verify ownership of your phone before choosing a new password.</p><label htmlFor="reset-phone">Phone number</label><input id="reset-phone" type="tel" autoComplete="tel" placeholder="+65 9123 4567" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} /><button disabled={pending}>Send SMS code</button></form>}
            {stage === "code" && <form onSubmit={verify}><label htmlFor="reset-code">SMS code</label><input id="reset-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} /><button disabled={pending}>Verify code</button></form>}
            {stage === "password" && <form onSubmit={complete}><label htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /><button disabled={pending}>Update password</button></form>}
            {stage === "complete" && <div><p className="intro">Password updated and existing sessions revoked.</p><button onClick={onBack}>Return to sign in</button></div>}
            {message !== undefined && <p className="notice" role="status">{message}</p>}
            {stage !== "complete" && <button className="link-button" onClick={onBack}>Back to sign in</button>}
        </section>
    );
}

async function post<T>(path: string, body: object): Promise<T> {
    const response = await fetch(`${apiDomain}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return response.json() as Promise<T>;
}
