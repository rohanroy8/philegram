import {
  getCountries, getCountryCallingCode, isSupportedCountry, parseDigits, parsePhoneNumberFromString,
} from "libphonenumber-js/min";
import type { CountryCode } from "libphonenumber-js/min";

export type { CountryCode } from "libphonenumber-js/min";

export interface PhoneCountry {
  code: CountryCode;
  name: string;
  callingCode: string;
}

export function suggestedPhoneCountry(locale: string): CountryCode | undefined {
  try {
    const { region } = new Intl.Locale(locale);
    return region && isSupportedCountry(region) ? region : undefined;
  } catch {
    return undefined;
  }
}

export function phoneCountries(locale: string): PhoneCountry[] {
  let names: Intl.DisplayNames;
  let sorter: Intl.Collator;
  try {
    names = new Intl.DisplayNames([locale, "en"], { type: "region" });
    sorter = new Intl.Collator([locale, "en"]);
  } catch {
    names = new Intl.DisplayNames("en", { type: "region" });
    sorter = new Intl.Collator("en");
  }
  return getCountries().map((code) => ({
    code,
    name: names.of(code) ?? code,
    callingCode: getCountryCallingCode(code),
  })).sort((left, right) => sorter.compare(left.name, right.name));
}

function searchText(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
}

export function findPhoneCountries(countries: PhoneCountry[], terms: string) {
  const query = searchText(terms.trim());
  const digits = /^[+\p{Nd}\s()-]+$/u.test(query) ? parseDigits(query) : "";
  return query ? countries.filter(({ code, name, callingCode }) =>
    searchText(name).includes(query) || code.toLowerCase() === query ||
    Boolean(digits && callingCode.startsWith(digits))) : countries;
}

type PhoneResult =
  | { kind: "ready"; number: string; country?: CountryCode }
  | { kind: "invalid" | "choose-country" };

export function normalizePhoneNumber(input: string, country?: CountryCode): PhoneResult {
  const text = input.trim().replace(/^＋/, "+");
  if (!text) return { kind: "invalid" };
  const international = text.startsWith("+");
  if (!international && !country) return { kind: "choose-country" };
  const phone = parsePhoneNumberFromString(text, { defaultCountry: international ? undefined : country, extract: false });
  if (!phone || phone.ext || !phone.isPossible()) return { kind: "invalid" };
  return { kind: "ready", number: phone.number, country: international ? phone.country : country };
}
