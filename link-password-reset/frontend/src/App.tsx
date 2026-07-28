import { FormEvent, useEffect, useState } from "react";
import EmailPassword from "supertokens-web-js/recipe/emailpassword";
import Session from "supertokens-web-js/recipe/session";
import { normalisePhoneNumber, validatePhoneNumber } from "./phone";
import RequestPasswordReset from "./RequestPasswordReset";
import SubmitNewPassword from "./SubmitNewPassword";

type Mode = "signIn" | "signUp" | "reset";

export default function App() {
    const [mode, setMode] = useState<Mode>("signIn");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState<string>();
    const [pending, setPending] = useState(false);
    const [userId, setUserId] = useState<string>();

    useEffect(() => { void Session.doesSessionExist().then(async (exists) => exists && setUserId(await Session.getUserId())); }, []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const error = validatePhoneNumber(phone);
        if (error !== undefined) return setMessage(error);
        setPending(true);
        setMessage(undefined);
        try {
            const formFields = [{ id: "email", value: normalisePhoneNumber(phone)! }, { id: "password", value: password }];
            const result = mode === "signUp" ? await EmailPassword.signUp({ formFields }) : await EmailPassword.signIn({ formFields });
            if (result.status === "OK") { setUserId(result.user.id); setPassword(""); return; }
            if (result.status === "FIELD_ERROR") return setMessage(result.formFields[0]?.error);
            setMessage(result.status === "WRONG_CREDENTIALS_ERROR" ? "Incorrect phone number or password." : "This request is not allowed.");
        } catch { setMessage("Unable to reach the authentication service."); } finally { setPending(false); }
    }

    if (window.location.pathname === "/auth/reset-password") return <SubmitNewPassword />;
    if (userId !== undefined) return <main className="shell"><section className="card"><p className="eyebrow">Authenticated session</p><h1>Signed in</h1><p className="user-id">User ID: {userId}</p><button onClick={() => void Session.signOut().then(() => setUserId(undefined))}>Sign out</button></section></main>;
    if (mode === "reset") return <main className="shell"><RequestPasswordReset onBack={() => setMode("signIn")} /></main>;

    return <main className="shell"><section className="card"><p className="eyebrow">Link reset example</p><h1>Phone + password</h1><p className="intro">The EmailPassword identifier stores a canonical E.164 phone number.</p><div className="mode-toggle"><button className={mode === "signIn" ? "selected" : ""} onClick={() => setMode("signIn")}>Sign in</button><button className={mode === "signUp" ? "selected" : ""} onClick={() => setMode("signUp")}>Create account</button></div><form onSubmit={submit}><label htmlFor="phone">Phone number</label><input id="phone" type="tel" autoComplete="tel" placeholder="+65 9123 4567" value={phone} onChange={(event) => setPhone(event.target.value)} /><label htmlFor="password">Password</label><input id="password" type="password" autoComplete={mode === "signUp" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} />{message !== undefined && <p className="notice" role="status">{message}</p>}<button disabled={pending}>{mode === "signUp" ? "Create account" : "Sign in"}</button></form>{mode === "signIn" && <button className="link-button" onClick={() => setMode("reset")}>Forgot password?</button>}</section></main>;
}
