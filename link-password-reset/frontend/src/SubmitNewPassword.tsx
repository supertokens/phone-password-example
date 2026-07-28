import { FormEvent, useState } from "react";
import EmailPassword from "supertokens-web-js/recipe/emailpassword";

export default function SubmitNewPassword() {
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState<string>();
    const [complete, setComplete] = useState(false);
    const [pending, setPending] = useState(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPending(true);
        setMessage(undefined);
        try {
            const result = await EmailPassword.submitNewPassword({ formFields: [{ id: "password", value: password }] });
            if (result.status === "FIELD_ERROR") return setMessage(result.formFields[0]?.error ?? "The password is invalid.");
            if (result.status === "RESET_PASSWORD_INVALID_TOKEN_ERROR") return setMessage("This reset link is invalid, expired, or already used.");
            window.history.replaceState({}, "", "/");
            setPassword("");
            setComplete(true);
        } catch { setMessage("Unable to reach the authentication service."); } finally { setPending(false); }
    }

    return <main className="shell"><section className="card"><p className="eyebrow">SMS reset link</p><h1>Choose a password</h1>{complete ? <div><p className="intro">Password updated and existing sessions revoked.</p><button onClick={() => window.location.assign("/")}>Return to sign in</button></div> : <form onSubmit={submit}><label htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /><button disabled={pending}>Update password</button></form>}{message !== undefined && <p className="notice" role="status">{message}</p>}</section></main>;
}
