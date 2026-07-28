import SuperTokens from "supertokens-web-js";
import EmailPassword from "supertokens-web-js/recipe/emailpassword";
import Session from "supertokens-web-js/recipe/session";

export const apiDomain = import.meta.env.VITE_API_DOMAIN ?? "http://localhost:3003";
const isResetRoute = window.location.pathname === "/auth/reset-password";
const resetParams = isResetRoute ? new URLSearchParams(window.location.search) : undefined;
const resetPasswordToken = resetParams?.get("token") ?? undefined;
const resetTenantId = resetParams?.get("tenantId") ?? undefined;

if (isResetRoute && window.location.search !== "") {
    window.history.replaceState({}, "", window.location.pathname);
}

SuperTokens.init({
    appInfo: { appName: "Phone + Password: Link Reset", apiDomain, apiBasePath: "/auth" },
    recipeList: [
        EmailPassword.init({
            override: {
                functions: (original) => ({
                    ...original,
                    getResetPasswordTokenFromURL: (input) =>
                        resetPasswordToken ?? original.getResetPasswordTokenFromURL(input),
                    getTenantIdFromURL: (input) => resetTenantId ?? original.getTenantIdFromURL(input),
                }),
            },
        }),
        Session.init(),
    ],
});
