import { t, uiLanguage } from "./i18n";
import { createMemo, createSignal, For, Show } from "solid-js";
import { findPhoneCountries, normalizePhoneNumber, phoneCountries } from "./phone-number";
import type { CountryCode, PhoneCountry } from "./phone-number";

export function PhoneLoginField(props: {
  country: CountryCode | undefined;
  chooseCountry: (country: CountryCode) => void;
  editNumber: () => void;
  busy: boolean;
  error: boolean;
}) {
  const countries = createMemo(() => phoneCountries(uiLanguage().formatLocale()));
  const [open, setOpen] = createSignal(false);
  const [query, setQuery] = createSignal("");
  const [highlight, setHighlight] = createSignal(0);
  const matches = createMemo(() => findPhoneCountries(countries(), query()));
  const active = () => matches()[highlight()];
  const selected = () => countries().find(({ code }) => code === props.country);
  let trigger!: HTMLButtonElement;
  let phone!: HTMLInputElement;
  const optionId = (code: CountryCode) => `phone-country-${code}`;
  const activeId = () => {
    const match = active();
    return match && optionId(match.code);
  };

  function choose(country: PhoneCountry) {
    props.chooseCountry(country.code);
    setOpen(false);
    phone.focus();
  }

  function openPicker() {
    setQuery("");
    const current = countries().findIndex(({ code }) => code === props.country);
    setHighlight(Math.max(0, current));
    setOpen(true);
  }

  function focusMatch() {
    const match = active();
    if (match) document.getElementById(optionId(match.code))?.scrollIntoView({ block: "nearest" });
  }

  function handleSearchKey(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.focus();
    } else if (event.key === "Enter") {
      event.preventDefault();
      const match = active();
      if (match) choose(match);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const last = matches().length - 1;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setHighlight((previous) => Math.max(0, Math.min(last, previous + direction)));
      requestAnimationFrame(focusMatch);
    }
  }

  return <>
    <label id="phone-country-label" for="phone-country-trigger">{t("countryOrCallingCode")}</label>
    <div class="phone-country" onFocusOut={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
      <button ref={trigger} id="phone-country-trigger" class="phone-country-trigger" type="button"
        aria-labelledby="phone-country-label phone-country-selection" aria-expanded={open() ? "true" : "false"}
        aria-controls={open() ? "phone-country-picker" : undefined} disabled={props.busy}
        onClick={() => open() ? setOpen(false) : openPicker()}
        onKeyDown={(event) => {
          if (!open() && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            openPicker();
          }
        }}>
        <span id="phone-country-selection">
          <Show when={selected()} fallback={t("selectCountry")}>
            {(country) => <>{country().name} <bdi dir="ltr">+{country().callingCode}</bdi></>}
          </Show>
        </span>
        <span class="icon icon--chevron" aria-hidden="true" />
      </button>
      <Show when={open()}>
        <div id="phone-country-picker" class="phone-country-picker">
          <label for="phone-country-search">{t("searchCountryOrCode")}</label>
          <input ref={(element) => {
            requestAnimationFrame(() => {
              if (open() && element.isConnected) {
                element.focus();
                focusMatch();
              }
            });
          }} id="phone-country-search" type="search" role="combobox" autocomplete="off"
            aria-expanded="true" aria-controls="phone-country-matches" aria-autocomplete="list"
            aria-activedescendant={activeId()}
            value={query()} onKeyDown={handleSearchKey} onInput={(event) => {
              setQuery(event.currentTarget.value);
              setHighlight(0);
              requestAnimationFrame(focusMatch);
            }} />
          <Show when={matches().length === 0}>
            <p role="status">{t("noMatchingCountriesTryACountryNameOrCalling")}</p>
          </Show>
          <ul id="phone-country-matches" class="phone-country-matches" role="listbox" aria-labelledby="phone-country-label" tabindex={-1}>
            <For each={matches()}>
              {(country) => <li id={optionId(country.code)} role="option"
                aria-selected={country.code === props.country ? "true" : "false"}
                class={country === active() ? "phone-country-active" : undefined}
                onMouseDown={(event) => event.preventDefault()} onClick={() => choose(country)}>
                <span>{country.name}</span><bdi dir="ltr">+{country.callingCode}</bdi>
              </li>}
            </For>
          </ul>
        </div>
      </Show>
    </div>
    <label for="credential">{t("phoneNumber")}</label>
    <input ref={phone} id="credential" name="credential" type="tel" autocomplete="tel" dir="ltr"
      required aria-describedby={props.error ? "signin-error" : undefined}
      onInput={(event) => {
        props.editNumber();
        const value = event.currentTarget.value.trimStart();
        if (!/^[+＋]/u.test(value)) return;
        const parsed = normalizePhoneNumber(value);
        if (parsed.kind === "ready" && parsed.country) props.chooseCountry(parsed.country);
      }} />
  </>;
}
