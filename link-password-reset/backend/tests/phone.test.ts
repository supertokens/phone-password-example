import assert from "node:assert/strict";
import test from "node:test";
import { normalisePhoneNumber, validatePhoneNumber } from "../src/phone";

test("normalises formatted international phone numbers", () => {
    assert.equal(normalisePhoneNumber("+65 9123-4567"), "+6591234567");
    assert.equal(validatePhoneNumber("+65 9123-4567"), undefined);
});

test("rejects invalid phone identifiers", () => {
    assert.equal(normalisePhoneNumber("6591234567"), undefined);
    assert.equal(normalisePhoneNumber("+012345678"), undefined);
});
