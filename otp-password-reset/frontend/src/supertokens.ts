import SuperTokens from "supertokens-web-js";
import EmailPassword from "supertokens-web-js/recipe/emailpassword";
import Session from "supertokens-web-js/recipe/session";

export const apiDomain = import.meta.env.VITE_API_DOMAIN ?? "http://localhost:3001";

SuperTokens.init({
    appInfo: { appName: "Phone + Password: OTP Reset", apiDomain, apiBasePath: "/auth" },
    recipeList: [
        EmailPassword.init({
            override: {
                functions: (original) => ({
                    ...original,
                    getResetPasswordTokenFromURL: (input) =>
                        typeof input.userContext?.passwordResetToken === "string"
                            ? input.userContext.passwordResetToken
                            : original.getResetPasswordTokenFromURL(input),
                    getTenantIdFromURL: (input) =>
                        typeof input.userContext?.tenantId === "string"
                            ? input.userContext.tenantId
                            : original.getTenantIdFromURL(input),
                }),
            },
        }),
        Session.init(),
    ],
});
