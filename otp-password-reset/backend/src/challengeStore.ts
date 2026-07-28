import { randomBytes } from "node:crypto";

export type ResetChallenge = {
    phoneNumber: string;
    recipeUserId: string;
    deviceId: string;
    preAuthSessionId: string;
};

export interface ChallengeStore {
    create(target?: ResetChallenge): Promise<string>;
    claim(requestId: string): Promise<ResetChallenge | undefined>;
    release(requestId: string): Promise<void>;
    delete(requestId: string): Promise<void>;
}

type StoredChallenge = {
    expiresAt: number;
    isClaimed: boolean;
    target?: ResetChallenge;
};

export class InMemoryChallengeStore implements ChallengeStore {
    private readonly challenges = new Map<string, StoredChallenge>();

    constructor(
        private readonly now: () => number = Date.now,
        private readonly lifetimeMs = 10 * 60 * 1000,
        private readonly maximumEntries = 10_000
    ) {}

    async create(target?: ResetChallenge): Promise<string> {
        this.sweep();
        if (this.challenges.size >= this.maximumEntries) {
            throw new Error("Reset challenge capacity exceeded.");
        }

        const requestId = randomBytes(32).toString("base64url");
        this.challenges.set(requestId, {
            target,
            expiresAt: this.now() + this.lifetimeMs,
            isClaimed: false,
        });
        return requestId;
    }

    async claim(requestId: string): Promise<ResetChallenge | undefined> {
        const challenge = this.challenges.get(requestId);
        if (challenge === undefined) {
            return undefined;
        }
        if (challenge.expiresAt <= this.now()) {
            this.challenges.delete(requestId);
            return undefined;
        }
        if (challenge.isClaimed) {
            return undefined;
        }

        challenge.isClaimed = true;
        return challenge.target;
    }

    async release(requestId: string): Promise<void> {
        const challenge = this.challenges.get(requestId);
        if (challenge !== undefined && challenge.expiresAt > this.now()) {
            challenge.isClaimed = false;
        }
    }

    async delete(requestId: string): Promise<void> {
        this.challenges.delete(requestId);
    }

    private sweep(): void {
        const now = this.now();
        for (const [requestId, challenge] of this.challenges) {
            if (challenge.expiresAt <= now) {
                this.challenges.delete(requestId);
            }
        }
    }
}
