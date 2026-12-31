import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fileSize } from "../src/inbox";
import { readPreferences, shouldSendOnEnter } from "../src/interface-preferences";

describe("Interface preferences", () => {
  it("preserves existing account settings and adds defaults for new settings", () => {
    const getItem = (key: string) => key === "philegram.preferences.alice"
      ? '{"inlineImages":false,"enterSends":false,"systemFonts":true,"fileSizeUnit":"decimal","autoplayGifs":null}'
      : null;
    const alice = readPreferences("alice", { getItem });
    assert.equal(alice.inlineImages, false);
    assert.equal(alice.enterSends, false);
    assert.equal(alice.systemFonts, true);
    assert.equal(alice.fileSizeUnit, "decimal");
    assert.equal(alice.autoplayGifs, true);
    assert.equal(readPreferences("bob", { getItem }).fileSizeUnit, "binary");
    assert.equal(readPreferences("bob", { getItem }).enterSends, true);
  });

  it("submits only an enabled, non-composing Enter without Shift", () => {
    const enter = { key: "Enter", shiftKey: false, isComposing: false, keyCode: 13 };
    assert.equal(shouldSendOnEnter(true, enter), true);
    assert.equal(shouldSendOnEnter(false, enter), false);
    assert.equal(shouldSendOnEnter(true, { ...enter, shiftKey: true }), false);
    assert.equal(shouldSendOnEnter(true, { ...enter, isComposing: true }), false);
    assert.equal(shouldSendOnEnter(true, { ...enter, keyCode: 229 }), false);
  });

  it("formats bytes with each unit boundary and distinguishes missing sizes from zero", () => {
    assert.equal(fileSize(1000, "binary"), "1,000 B");
    assert.equal(fileSize(1000, "decimal"), "1 kB");
    assert.equal(fileSize(1024, "binary"), "1 KiB");
    assert.equal(fileSize(1024 ** 2, "binary"), "1 MiB");
    assert.equal(fileSize(0, "binary"), "Size unavailable");
    assert.equal(fileSize(0, "binary", true), "0 B");
    assert.equal(fileSize(-1, "decimal"), "Size unavailable");
  });
});
