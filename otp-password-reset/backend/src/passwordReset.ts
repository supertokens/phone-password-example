import express from "express";
import SuperTokens from "supertokens-node";
import EmailPassword from "supertokens-node/recipe/emailpassword";
import Passwordless from "supertokens-node/recipe/passwordless";
import { ChallengeStore, InMemoryChallengeStore, ResetChallenge } from "./challengeStore";
import { normalisePhoneNumber } from "./phone";

const tenantId = "public";

export function registerPasswordResetRoutes(
    app: express.Express,
    challengeStore: ChallengeStore = new InMemoryChallengeStore()
): void {
    app.post("/api/password-reset/start", async (request, response, next) => {
        try {
            response.setHeader("Cache-Control", "no-store");
            const phoneNumber = normalisePhoneNumber(request.body?.phoneNumber);
            if (phoneNumber === undefined) {
                response.status(400).json({ status: "FIELD_ERROR", message: "Enter a valid international phone number." });
                return;
            }
            const recipeUserId = await findEmailPasswordRecipeUserId(phoneNumber);
            let challenge: ResetChallenge | undefined;
            if (recipeUserId !== undefined) {
                const code = await Passwordless.createCode({ phoneNumber, tenantId });
                challenge = {
                    phoneNumber,
                    recipeUserId,
                    deviceId: code.deviceId,
                    preAuthSessionId: code.preAuthSessionId,
                };
                await Passwordless.sendSms({
                    type: "PASSWORDLESS_LOGIN",
                    isFirstFactor: true,
                    phoneNumber,
                    userInputCode: code.userInputCode,
                    codeLifetime: code.codeLifetime,
                    preAuthSessionId: code.preAuthSessionId,
                    tenantId,
                });
            }

            const requestId = await challengeStore.create(challenge);
            response.json({ status: "OK", requestId });
        } catch (error) {
            next(error);
        }
    });

    app.post("/api/password-reset/verify", async (request, response, next) => {
        const requestId = typeof request.body?.requestId === "string" ? request.body.requestId : "";
        let shouldRelease = false;

        try {
            response.setHeader("Cache-Control", "no-store");
            const code = typeof request.body?.code === "string" ? request.body.code : "";
            const challenge = await challengeStore.claim(requestId);
            shouldRelease = challenge !== undefined;

            if (challenge === undefined || code.length === 0) {
                response.status(400).json(invalidCodeResponse());
                return;
            }

            const check = await Passwordless.checkCode({
                deviceId: challenge.deviceId,
                preAuthSessionId: challenge.preAuthSessionId,
                userInputCode: code,
                tenantId,
            });
            if (check.status !== "OK" || check.consumedDevice.phoneNumber !== challenge.phoneNumber) {
                response.status(400).json(invalidCodeResponse());
                return;
            }

            const token = await EmailPassword.createResetPasswordToken(
                tenantId,
                challenge.recipeUserId,
                challenge.phoneNumber
            );
            if (token.status !== "OK") {
                response.status(400).json(invalidCodeResponse());
                return;
            }

            shouldRelease = false;
            await challengeStore.delete(requestId);
            await Passwordless.revokeCode({ preAuthSessionId: challenge.preAuthSessionId, tenantId });
            response.json({ status: "OK", resetToken: token.token, tenantId });
        } catch (error) {
            next(error);
        } finally {
            if (shouldRelease) {
                await challengeStore.release(requestId);
            }
        }
    });
}

async function findEmailPasswordRecipeUserId(phoneNumber: string): Promise<string | undefined> {
    const users = await SuperTokens.listUsersByAccountInfo(tenantId, { email: phoneNumber });
    for (const user of users) {
        const loginMethod = user.loginMethods.find(
            (method) => method.recipeId === "emailpassword" && method.hasSameEmailAs(phoneNumber)
        );
        if (loginMethod !== undefined) {
            return loginMethod.recipeUserId.getAsString();
        }
    }
    return undefined;
}

function invalidCodeResponse() {
    return { status: "INVALID_CODE", message: "The code is invalid or expired." };
}
