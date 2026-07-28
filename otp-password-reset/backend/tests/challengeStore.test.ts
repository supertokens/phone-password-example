import assert from "node:assert/strict";
import test from "node:test";
import { InMemoryChallengeStore, ResetChallenge } from "../src/challengeStore";

const target: ResetChallenge = {
    phoneNumber: "+6591234567",
    recipeUserId: "recipe-user-id",
    deviceId: "device-id",
    preAuthSessionId: "pre-auth-session-id",
};

test("claims a challenge exclusively and allows release", async () => {
    const store = new InMemoryChallengeStore();
    const requestId = await store.create(target);

    assert.deepEqual(await store.claim(requestId), target);
    assert.equal(await store.claim(requestId), undefined);
    await store.release(requestId);
    assert.deepEqual(await store.claim(requestId), target);
});

test("expires and deletes challenges", async () => {
    let now = 100;
    const store = new InMemoryChallengeStore(() => now, 10);
    const requestId = await store.create(target);

    now = 110;
    assert.equal(await store.claim(requestId), undefined);
    await store.delete(requestId);
    assert.equal(await store.claim(requestId), undefined);
});
