import { english, type TextKey } from "./locales/en";

export class InterfaceError extends Error {
  constructor(readonly key: TextKey) {
    super(english[key]);
  }
}
