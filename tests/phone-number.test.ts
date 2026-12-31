import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { describe, it } from "node:test";
import { findPhoneCountries, normalizePhoneNumber, phoneCountries, suggestedPhoneCountry } from "../src/phone-number";

describe("phone sign-in", () => {
  it("suggests only explicit supported locale regions", () => {
    assert.equal(suggestedPhoneCountry("en-IN"), "IN");
    assert.equal(suggestedPhoneCountry("sr-Latn-RS-u-nu-latn"), "RS");
    for (const locale of ["en", "zh-Hant", "en-001", "en-ZZ", "en_US"]) {
      assert.equal(suggestedPhoneCountry(locale), undefined);
    }
  });

  it("searches localized names, ISO codes and calling codes", () => {
    const countries = phoneCountries("fr-FR");
    const codes = (query: string) => findPhoneCountries(countries, query).map(({ code }) => code);
    assert.ok(codes("cote d’i").includes("CI"));
    assert.ok(codes("gb").includes("GB"));
    assert.ok(codes("+44").includes("GB"));
    assert.ok(codes("+١").includes("CA"));
    assert.deepEqual(codes("nowhereville"), []);
  });

  it("normalizes national numbers only with a selected country", () => {
    assert.deepEqual(normalizePhoneNumber("020 7946 0958", "GB"),
      { kind: "ready", number: "+442079460958", country: "GB" });
    assert.deepEqual(normalizePhoneNumber("020 7946 0958"), { kind: "choose-country" });
    assert.deepEqual(normalizePhoneNumber("12", "GB"), { kind: "invalid" });
  });

  it("accepts complete pasted numbers independently of the selected country", () => {
    assert.deepEqual(normalizePhoneNumber(" +1 (202) 555-0123 ", "IN"),
      { kind: "ready", number: "+12025550123", country: "US" });
    assert.deepEqual(normalizePhoneNumber("＋٤٤ ٢٠٧٩٤٦٠٩٥٨"),
      { kind: "ready", number: "+442079460958", country: "GB" });
    assert.deepEqual(normalizePhoneNumber("+1 555 555 0123"),
      { kind: "ready", number: "+15555550123", country: undefined });
    assert.deepEqual(normalizePhoneNumber("+800 12345678"),
      { kind: "ready", number: "+80012345678", country: undefined });
  });

  it("rejects extensions, partial input and numbers embedded in prose", () => {
    for (const value of ["+44", "+44 20 7946 0958 ext. 7", "Contact +44 20 7946 0958"]) {
      assert.deepEqual(normalizePhoneNumber(value, "GB"), { kind: "invalid" });
    }
  });
});

describe("Philegram branding", () => {
  it("references nonempty assets from the document, login and menu controls", () => {
    const index = readFileSync("index.html", "utf8");
    const app = readFileSync("src/App.tsx", "utf8");
    assert.match(index, /<link rel="icon"[^>]+href="\/philegram-favicon\.png"/);
    assert.match(app, /const brandImage = [^;]+philegram-mark\.webp/);
    assert.match(app, /class="signin-mark" src=\{brandImage\}/);
    assert.equal([...app.matchAll(/class="brand-mark"[\s\S]*?<img src=\{brandImage\}/g)].length, 2);
    for (const filename of ["philegram-mark.webp", "philegram-favicon.png"]) {
      assert.ok(statSync(`public/${filename}`).size > 0);
    }
  });
});
