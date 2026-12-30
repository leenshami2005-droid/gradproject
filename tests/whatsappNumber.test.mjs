import assert from "node:assert/strict";
import test from "node:test";
import { normalizeWhatsAppNumber } from "../src/features/sos/utils/whatsappNumber.js";

test("normalizes Jordanian mobile numbers and localized digits", () => {
  for (const input of [
    "079 123 4567", "٠٧٩١٢٣٤٥٦٧", "۰۷۹۱۲۳۴۵۶۷",
    "+962 79-123-4567", "00962791234567",
  ]) {
    assert.equal(normalizeWhatsAppNumber(input), "+962791234567", input);
  }
});

test("preserves international calling codes and strips separators", () => {
  assert.equal(normalizeWhatsAppNumber("+1 (202) 555-0123"), "+12025550123");
  assert.equal(normalizeWhatsAppNumber("0044 7700 900123"), "+447700900123");
});

test("rejects blank, ambiguous, malformed and incorrectly sized input", () => {
  for (const input of [
    "", "   ", "079123", "07912345678", "07912a4567", "+9620791234567",
    "+96279123456", "+0123456789", "++12025550123", "1234567890",
    "+1234567", "+1234567890123456",
  ]) {
    assert.equal(normalizeWhatsAppNumber(input), null, input);
  }
});
