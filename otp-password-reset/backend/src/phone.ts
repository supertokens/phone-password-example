export const E164_PHONE_NUMBER = /^\+[1-9]\d{7,14}$/;

export function normalisePhoneNumber(value: unknown): string | undefined {
    if (typeof value !== "string") {
        return undefined;
    }
    const normalised = value.replace(/[\s-]/g, "");
    return E164_PHONE_NUMBER.test(normalised) ? normalised : undefined;
}

export function validatePhoneNumber(value: unknown): string | undefined {
    return normalisePhoneNumber(value) === undefined
        ? "Enter a phone number in international format, for example +65 9123 4567."
        : undefined;
}
