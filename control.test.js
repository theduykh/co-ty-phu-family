import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { controls } from "./control.js";
import { act, advance, create, defaults, H, priceOf, rent } from "./game.js";
test("Migration, pause, sandbox, checkpoints and PIN revocation", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE family_season(id integer PRIMARY KEY,data text NOT NULL)",
  );
  const open = () =>
    controls(
      db,
      "x".repeat(32),
      Array.from({ length: 13 }, (_, i) => String(100000 + i)),
    );
  let ctl = open(),
    s = create(Date.now()),
    v = 0;
  delete s.rules;
  const die = () => 1;
  const change = (op, data = {}) => {
    const result = ctl.change({ op, version: v, ...data }, s, die);
    v++;
    s = result.s;
    return result;
  };
  act(s, 0, { kind: "roll" }, Date.now(), die);
  act(s, 0, { kind: "invest", i: 2, level: -1 }, Date.now(), die);
  s.players[1].auto = true;
  const before = s.players[0].cash;
  t.mock.timers.tick(60000);
  change("pause");
  const left = s.end - Date.now();
  t.mock.timers.tick(4 * H);
  advance(s, Date.now(), die);
  assert.equal(s.tick, 0);
  assert.throws(() => act(s, 0, { kind: "roll" }, Date.now(), die));
  change("resume");
  assert.equal(s.end - Date.now(), left);
  assert.equal(s.players[0].cash, before);
  change("backup");
  const saved = ctl.status(s, []).backups[0].id;
  change("trial");
  assert.equal(s.trial, true);
  assert.equal(s.lots[2], null);
  change("rules", {
    rules: { ...defaults, cash: 890000, land: 200, rent: 5, income: 888 },
  });
  assert.equal(s.players[0].cash, 1000000);
  change("reset");
  assert.equal(s.players[0].cash, 890000);
  for (const p of s.players) p.auto = false;
  assert.equal(priceOf(2, s), 416000);
  assert.equal(rent(2, 0, s), 20800);
  t.mock.timers.tick(H);
  advance(s, Date.now(), die);
  assert.equal(s.players[0].cash, 890888);
  assert.throws(() => change("profile", { id: 0, name: "Ba", pin: "12345" }));
  assert.equal(
    change("profile", {
      id: 0,
      name: "Ba",
      pin: "123456",
      look: { body: "tall", hat: "fedora", hair: "parted", acc: "glasses" },
    }).revoke,
    0,
  );
  assert.equal(s.players[0].look.hat, "fedora");
  assert.equal(ctl.profiles()[0].look.acc, "glasses");
  ctl = open();
  assert(ctl.match(0, "123456"));
  assert(!ctl.match(0, "100000"));
  assert(!JSON.stringify(ctl.status(s, [0])).includes("123456"));
  change("return");
  assert.equal(ctl.status(s, []).rules.cash, 1000000);
  assert.equal(s.players[0].name, "Ba");
  assert(s.paused);
  assert.equal(s.lots[2].id, 0);
  change("end");
  t.mock.timers.tick(24 * H);
  advance(s, Date.now(), die);
  assert.equal(s.tick, 0);
  change("reset");
  assert.equal(s, null);
  change("restore", { id: saved });
  assert(s.paused);
  assert.equal(s.players[0].cash, before);
  assert.equal(s.players[0].name, "Ba");
  assert.equal(s.end - s.paused, left);
  for (let i = 0; i < 31; i++) change("backup");
  assert.equal(ctl.status(s, []).backups.length, 30);
  assert.throws(() => change("restore", { id: saved }));
  db.close();
});
