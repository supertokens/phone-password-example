import express from "express";
import SuperTokens from "supertokens-node";
import EmailPassword from "supertokens-node/recipe/emailpassword";
import { normalisePhoneNumber } from "./phone";
import { sendResetLinkSms } from "./sms";

const tenantId = "public";

export function registerPasswordResetRoutes(app: express.Express): void {
    app.post("/api/password-reset/start", async (request, response, next) => {
        try {
            response.setHeader("Cache-Control", "no-store");
            const phoneNumber = normalisePhoneNumber(request.body?.phoneNumber);
            if (phoneNumber === undefined) {
                response.status(400).json({ status: "FIELD_ERROR", message: "Enter a valid international phone number." });
                return;
            }
            const recipeUserId = await findEmailPasswordRecipeUserId(phoneNumber);
            if (recipeUserId !== undefined) {
                const result = await EmailPassword.createResetPasswordLink(tenantId, recipeUserId, phoneNumber);
                if (result.status === "OK") {
                    await sendResetLinkSms(phoneNumber, result.link);
                }
            }

            response.json({ status: "OK" });
        } catch (error) {
            next(error);
        }
    });
}

async function findEmailPasswordRecipeUserId(phoneNumber: string): Promise<string | undefined> {
    const users = await SuperTokens.listUsersByAccountInfo(tenantId, { email: phoneNumber });
    for (const user of users) {
        const loginMethod = user.loginMethods.find(
            (method) => method.recipeId === "emailpassword" && method.hasSameEmailAs(phoneNumber)
        );
        if (loginMethod !== undefined) return loginMethod.recipeUserId.getAsString();
    }
    return undefined;
}
