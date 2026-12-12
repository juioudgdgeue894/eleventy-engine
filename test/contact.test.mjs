// Tests for functions/api/contact.js (the shared contact-form handler).
// The handler is ESM in a CommonJS package, so it's copied to a temp .mjs and
// imported from there. EMAIL.send is a fake that records each send.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const engine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "contact-test-"));
const copy = path.join(tmp, "contact.mjs");
fs.copyFileSync(path.join(engine, "functions", "api", "contact.js"), copy);
const { onRequestPost } = await import(pathToFileURL(copy).href);

function env(extra = {}) {
  const sent = [];
  return {
    sent,
    CONTACT_TO: "owner@client.example",
    CONTACT_FROM: "Site <noreply@client.example>",
    CONTACT_ARCHIVE: "form@jacklamond.co.uk",
    EMAIL: { send: async (m) => { sent.push(m); } },
    ...extra,
  };
}

async function post(e, fields, headers = {}) {
  const body = new URLSearchParams({ name: "Sam Brown", email: "sam@gmail.com", ...fields });
  const request = new Request("https://client.example/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", ...headers },
    body,
  });
  return onRequestPost({ request, env: e });
}

// The real "Tourist" spam from 6-12 Dec 2026 (form@jacklamond.co.uk).
const SPAM = [
  { name: "Conrad Lehmann", email: "conrad@touristroam.com", message: 'Hello,\n\nWe run Tourist, a travel catalogue, and would like to add your business. It is free for you, with no commission.\n\nJust reply "yes" to conrad@touristroam.com and I\'ll add you myself. Or add it yourself here: touristroam.com\n\nConrad' },
  { name: "Clara Moreau", email: "clara@tourvisiting.com", message: 'Hi there,\n\nWe run Tourist, a catalogue for travelers, and we want to add your business to it. It\'s free for you and there is no commission.\n\nJust reply "yes" to clara@tourvisiting.com and I\'ll add you myself. Or you can add your business yourself here: tourvisiting.com\n\nClara' },
  { name: "Quentin Morel", email: "quentin@touristridge.com", message: 'Hi,\n\nWe run Tourist, a travel catalogue, and would like to add your business. It is free and there is no commission.\n\nIf you want, reply "yes" to quentin@touristridge.com and I will add you. Or add it yourself here: touristridge.com\n\nQuentin' },
  { name: "Oscar Lund", email: "oscar@travelitout.com", message: "Hello,\n\nWe're making Tourist, a travel catalogue, and would like to have you in it. Add your listing at travelitout.com - it costs nothing and there's no commission.\n\nIf anything is unclear, email oscar@travelitout.com.\n\nOscar" },
];

const REAL = [
  "Hi, could I book a consultation for next Tuesday at 10.30? My email is sam.brown@btinternet.co.uk or call 07700 900123.",
  "Hello! Do you have availability on 14.02.2027 for a party of 8? Budget about £1,200. Thanks.",
  "I'm based in St.Andrews, is that within your area? Also e.g. a half-sleeve, roughly what price? i.e. ballpark is fine.",
  "Please reply to me at sam_b@outlook.com - my old address sam@hotmail.co.uk no longer works.",
  "Can you quote for 3 rooms? Ceiling height 2.4m, about 12.5 sq m each. Mr.Smith recommended you.",
  "Hello,\nI saw your page and loved the work.\nWould love to chat.\n\nSam",
];

for (const s of SPAM) {
  test(`spam held back from client: ${s.name}`, async () => {
    const e = env();
    const res = await post(e, s);
    assert.equal(res.status, 303);
    assert.match(res.headers.get("Location"), /\/thanks\/$/);
    assert.equal(e.sent.length, 1, "only the quarantine copy is sent");
    assert.equal(e.sent[0].to, "form@jacklamond.co.uk");
    assert.match(e.sent[0].subject, /\[Filtered\]/);
    assert.ok(!e.sent.some((m) => m.to === "owner@client.example"), "client never gets it");
  });
}

for (const message of REAL) {
  test(`real enquiry reaches client: ${message.slice(0, 40)}`, async () => {
    const e = env();
    const res = await post(e, { message });
    assert.equal(res.status, 303);
    assert.match(res.headers.get("Location"), /\/thanks\/$/);
    assert.equal(e.sent[0].to, "owner@client.example");
    assert.doesNotMatch(e.sent[1].subject, /Filtered/);
  });
}

test("spam with no archive set: nothing sent, visitor still sees thanks", async () => {
  const e = env({ CONTACT_ARCHIVE: undefined });
  const res = await post(e, SPAM[0]);
  assert.match(res.headers.get("Location"), /\/thanks\/$/);
  assert.equal(e.sent.length, 0);
});

test("CONTACT_ALLOW_LINKS turns the bare-domain filter off", async () => {
  const e = env({ CONTACT_ALLOW_LINKS: "1" });
  await post(e, SPAM[0]);
  assert.equal(e.sent[0].to, "owner@client.example");
});

test("full URLs are still dropped outright", async () => {
  const e = env();
  const res = await post(e, { message: "Cheap SEO https://spam.example/offer" });
  assert.match(res.headers.get("Location"), /\/thanks\/$/);
  assert.equal(e.sent.length, 0);
});

test("honeypot still drops", async () => {
  const e = env();
  await post(e, { message: "hi", "bot-field": "x" });
  assert.equal(e.sent.length, 0);
});

test("monitor delivery probe is not filtered", async () => {
  const e = env({ CONTACT_TEST_SECRET: "s" });
  const res = await post(e, { message: "probe from example.com" }, { "X-Contact-Test": "s" });
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(e.sent[0].to, "form@jacklamond.co.uk");
  assert.doesNotMatch(e.sent[0].subject, /Filtered/);
});
