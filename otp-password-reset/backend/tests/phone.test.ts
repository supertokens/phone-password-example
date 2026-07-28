import assert from "node:assert/strict";
import test from "node:test";
import { normalisePhoneNumber, validatePhoneNumber } from "../src/phone";

test("normalises spaces and dashes to E.164", () => {
    assert.equal(normalisePhoneNumber("+65 9123-4567"), "+6591234567");
    assert.equal(validatePhoneNumber("+65 9123-4567"), undefined);
});

test("rejects invalid E.164 identifiers", () => {
    assert.equal(normalisePhoneNumber("6591234567"), undefined);
    assert.equal(normalisePhoneNumber("+012345678"), undefined);
    assert.equal(normalisePhoneNumber("+1234567"), undefined);
});
