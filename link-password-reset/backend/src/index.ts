import "dotenv/config";
import cors from "cors";
import express from "express";
import SuperTokens from "supertokens-node";
import { errorHandler, middleware } from "supertokens-node/framework/express";
import EmailPassword from "supertokens-node/recipe/emailpassword";
import Session from "supertokens-node/recipe/session";
import { registerPasswordResetRoutes } from "./passwordReset";
import { normalisePhoneNumber, validatePhoneNumber } from "./phone";

const apiPort = Number(process.env.API_PORT ?? 3003);
const apiDomain = process.env.API_DOMAIN ?? `http://localhost:${apiPort}`;
const websiteDomain = process.env.WEBSITE_DOMAIN ?? "http://localhost:3002";
const smsDelivery = process.env.SMS_DELIVERY ?? "console";

if (smsDelivery !== "console") {
    throw new Error(`Unsupported SMS_DELIVERY provider: ${smsDelivery}`);
}
if (process.env.NODE_ENV === "production") {
    throw new Error("Configure a real SMS delivery provider before running in production.");
}

function normalisePhoneField(formFields: { id: string; value: unknown }[]): void {
    const field = formFields.find((candidate) => candidate.id === "email");
    const phoneNumber = normalisePhoneNumber(field?.value);
    if (field !== undefined && phoneNumber !== undefined) field.value = phoneNumber;
}

SuperTokens.init({
    framework: "express",
    supertokens: {
        connectionURI: process.env.SUPERTOKENS_CONNECTION_URI ?? "http://localhost:3567",
        ...(process.env.SUPERTOKENS_API_KEY === undefined ? {} : { apiKey: process.env.SUPERTOKENS_API_KEY }),
    },
    appInfo: {
        appName: "Phone + Password: Link Reset",
        apiDomain,
        websiteDomain,
        apiBasePath: "/auth",
        websiteBasePath: "/auth",
    },
    recipeList: [
        EmailPassword.init({
            signUpFeature: {
                formFields: [{ id: "email", validate: async (value) => validatePhoneNumber(value) }],
            },
            override: {
                apis: (original) => ({
                    ...original,
                    emailExistsGET: undefined,
                    generatePasswordResetTokenPOST: undefined,
                    signUpPOST: async (input) => {
                        normalisePhoneField(input.formFields);
                        return original.signUpPOST!(input);
                    },
                    signInPOST: async (input) => {
                        normalisePhoneField(input.formFields);
                        return original.signInPOST!(input);
                    },
                    passwordResetPOST: async (input) => {
                        const result = await original.passwordResetPOST!(input);
                        if (result.status === "OK") {
                            await Session.revokeAllSessionsForUser(result.user.id, true, input.tenantId, input.userContext);
                        }
                        return result;
                    },
                }),
            },
        }),
        Session.init(),
    ],
});

const app = express();
app.use(cors({ origin: websiteDomain, allowedHeaders: ["content-type", ...SuperTokens.getAllCORSHeaders()], credentials: true }));
app.use(express.json());
app.use(middleware() as unknown as express.RequestHandler);
registerPasswordResetRoutes(app);
app.use(errorHandler() as unknown as express.ErrorRequestHandler);
app.listen(apiPort, () => console.log(`Link reset API listening at ${apiDomain}`));
