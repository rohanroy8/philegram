import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { allChats, chatTime, messageDay, messageTime, stripEmoji } from "../src/inbox";

describe("inbox helpers", () => {
  it("exports allChats identifier", () => {
    assert.equal(allChats, "all");
  });

  it("formats today as 'Today' in messageDay", () => {
    const now = Date.now();
    assert.equal(messageDay(now), "Today");
  });

  it("formats past dates as a readable day label in messageDay", () => {
    const past = Date.UTC(2020, 0, 15, 12, 0, 0);
    const label = messageDay(past);
    assert.notEqual(label, "Today");
    assert.ok(label.length > 0);
  });

  it("returns empty string for timestamp 0 in chatTime", () => {
    assert.equal(chatTime(0), "");
  });

  it("returns time string for today and short date for past days in chatTime", () => {
    const now = Date.now();
    assert.equal(chatTime(now), messageTime(now));

    const past = Date.UTC(2020, 5, 10, 12, 0, 0);
    const formatted = chatTime(past);
    assert.ok(formatted.length > 0);
    assert.notEqual(formatted, messageTime(past));
  });

  it("strips emojis from interface labels while preserving fallback text", () => {
    assert.equal(stripEmoji("🚀 Dev Updates"), "Dev Updates");
    assert.equal(stripEmoji("Work 💼 / Notes 📝"), "Work / Notes");
    assert.equal(stripEmoji("Plain Title"), "Plain Title");
  });
});
