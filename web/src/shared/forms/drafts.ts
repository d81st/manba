// Unsaved text of a form, kept in this browser until it is saved: a closed
// tab, a dead battery or an ended session does not lose it. Forms of the admin
// panel use the local storage and outlive signing out (a session often ends in
// the middle of an edit); a reader's text lives only as long as the tab.
export type Draft = { data: string; base: string; at: number; sent?: boolean };

const PREFIX = "manba:draft:";
const KEEP_DAYS = 30;

const storage = (own: boolean) => (own ? window.sessionStorage : window.localStorage);

export function parseDraft(raw: string | null, now = Date.now()): Draft | null {
  if (!raw) return null;
  try {
    const d: unknown = JSON.parse(raw);
    if (!d || typeof d !== "object") return null;
    const { data, base, at, sent } = d as Record<string, unknown>;
    if (typeof data !== "string" || typeof base !== "string" || typeof at !== "number") return null;
    if (now - at > KEEP_DAYS * 86_400_000) return null;
    return { data, base, at, sent: sent === true };
  } catch {
    return null;
  }
}

export function readDraft(name: string, own = false): Draft | null {
  try {
    return parseDraft(storage(own).getItem(PREFIX + name));
  } catch {
    return null; // private mode, storage turned off
  }
}

export function writeDraft(name: string, draft: Draft, own = false) {
  try {
    storage(own).setItem(PREFIX + name, JSON.stringify(draft));
  } catch {} // full or turned off: the form still works
}

export function dropDraft(name: string, own = false) {
  try {
    storage(own).removeItem(PREFIX + name);
  } catch {}
}

// On the login page: what a reader began to write does not wait for the next person.
export function dropReaderDrafts() {
  try {
    for (const key of Object.keys(window.sessionStorage)) if (key.startsWith(PREFIX)) window.sessionStorage.removeItem(key);
  } catch {}
}

// The boxes of a plain form in their order, without hidden ones and buttons.
type Box = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const boxesOf = (form: HTMLFormElement) =>
  [...form.elements].filter(
    (el): el is Box =>
      (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && !["hidden", "submit", "button"].includes(el.type))) &&
      Boolean(el.name),
  );
const ticked = (box: Box): box is HTMLInputElement => box instanceof HTMLInputElement && (box.type === "checkbox" || box.type === "radio");

export function formText(form: HTMLFormElement): string {
  return JSON.stringify(boxesOf(form).map((box) => [box.name, ticked(box) ? `${box.value}:${box.checked}` : box.value]));
}

// The same text as the server gave it, before anything was typed.
export function formStart(form: HTMLFormElement): string {
  const first = (box: Box) => {
    if (box instanceof HTMLSelectElement) return ([...box.options].find((o) => o.defaultSelected) ?? box.options[0])?.value ?? "";
    return ticked(box) ? `${box.value}:${box.defaultChecked}` : box.defaultValue;
  };
  return JSON.stringify(boxesOf(form).map((box) => [box.name, first(box)]));
}

export function fillForm(form: HTMLFormElement, data: string) {
  let saved: [string, string][];
  try {
    saved = JSON.parse(data);
  } catch {
    return;
  }
  boxesOf(form).forEach((box, i) => {
    const [name, value] = saved[i] ?? [];
    if (name !== box.name || value === undefined) return; // the form has changed since
    if (ticked(box)) {
      if (value.startsWith(`${box.value}:`)) box.checked = value.endsWith(":true");
    } else box.value = value;
  });
}
