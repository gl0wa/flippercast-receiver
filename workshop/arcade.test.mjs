import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from './fixture.mjs';

const buttons = {u:'up', d:'down', l:'left', r:'right', o:'ok'};
function play(app, route) {
  let now = 50000;
  for (const c of route) {
    assert.ok(buttons[c]);
    app.key(buttons[c],now);
    app.draw(now);
    now += 9000;
  }
  return app.draw(now);
}
function expect(labels, item) {
  assert.ok(labels.includes(item), 'Missing '+item+' in '+labels.join(' | '));
}
function campaign(slug, routes, result) {
  const app = open('arcade',slug);
  const initial = app.draw();
  for (const route of routes) {
    const labels = play(app,route);
    expect(labels,result);
    assert.deepEqual(play(app,'ulrd'),labels);
    if (route === routes.at(-1)) expect(labels,'OK   Replay all');
    app.key('ok');
  }
  assert.deepEqual(app.draw(),initial);
}

test('relay powers each lamp, locks the solved board and loops', () => {
  campaign('relay',["orro","ouorodoro","oddorouorouoro","orouolouorroroddoro","ouorrododolodorrorouo"],'Lamp online!');
});
test('relay breaks a live connection, restores it, and resets below the grid', () => {
  const a = open('arcade','relay');
  const start = a.draw();
  assert.equal(play(a,'o')[3],'3');
  assert.equal(play(a,'lo')[3],'0');
  assert.equal(play(a,'o')[3],'3');
  expect(play(a,'ddddd'),'OK   Reset circuit');
  assert.deepEqual(play(a,'o'),start);
});
test('relay can undo from below any column and returns to the rotated tile', () => {
  const a = open('arcade','relay');
  const start = a.draw();
  const first = play(a,'o');
  expect(play(a,'lorrrddd'),'Left   Undo last turn');
  assert.deepEqual(play(a,'l'),first);
  assert.deepEqual(play(a,'dddl'),start);
  expect(play(a,'orro'),'Lamp online!');
});

test('cargo ships every bay and replays', () => {
  campaign('cargo',['rrr','drrrulu','lluddul','uudrrrurrululdd','uuulldlulddrrrdruuu'],'Shipped!');
});
test('cargo blocks walls, cancels the menu, undoes a push and resets', () => {
  const a = open('arcade','cargo');
  const start = a.draw();
  expect(play(a,'o'),'No moves to undo.');
  expect(play(a,'ll'),'Wall ahead!');
  assert.equal(a.draw()[5],'1');
  assert.deepEqual(play(a,'oro'),start);
  expect(play(a,'rrou'),'OK   Undo / reset');
  assert.equal(play(a,'oo')[5],'1');
  assert.equal(play(a,'r')[3],'0 / 1');
  expect(play(a,'r'),'Shipped!');
});
test('cargo cannot push a pair of crates or undo a blocked move', () => {
  const a = open('arcade','cargo');
  const blocked = play(a,'rrrodrrruluorrruullld');
  expect(blocked,'No room to push.');
  assert.equal(play(a,'oo')[5],String(Number(blocked[5])-1));
});
test('cargo flags a dead push along a wall and lets the player undo it', () => {
  const a = open('arcade','cargo');
  expect(a.draw(),'D-pad   Move robot');
  const safe = play(a,'drru');
  assert.doesNotMatch(safe.join(' '),/stuck/);
  expect(play(a,'u'),'Crate stuck! OK twice to undo.');
  expect(play(a,'o'),'← →   Switch to reset');
  expect(play(a,'o'),'Move undone.');
  expect(play(a,'u'),'Crate stuck! OK twice to undo.');
});

test('orbit lands at all sites, including the last with no fuel left', () => {
  campaign('orbit',['oruoud','ooulud','oouruud','oluouud'],'Touchdown!');
});
test('orbit rejects flight outside the map, retries and applies gravity to lateral thrust', () => {
  const a = open('arcade','orbit');
  const start = a.draw();
  expect(play(a,'u'),'Off course');
  assert.deepEqual(play(a,'o'),start);
  const moving = play(a,'r');
  expect(moving,'1 right');
  assert.equal(moving[5],'1');
  expect(play(a,'ooo'),'Sideways skid');
  expect(play(a,'ooooo'),'Missed pad');
});
test('orbit can coast but cannot burn on empty', () => {
  const a = open('arcade','orbit');
  const empty = play(a,'dududud');
  assert.match(empty[6],/Fuel +0 /);
  assert.deepEqual(play(a,'ulrd'),empty);
  assert.notDeepEqual(play(a,'o'),empty);
});
test('orbit previews a risky coast and explains how to avoid the crash', () => {
  const a = open('arcade','orbit');
  expect(play(a,'oruou'),'OK   Coast  •  Sideways skid');
  const end = play(a,'o');
  expect(end,'Sideways skid');
  expect(end,'Down stops sideways drift.');
  assert.match(end[6],/Turn 6$/);
  expect(play(a,'ooruoud'),'Touchdown!');
});

test('duel rejects disconnected and occupied cells without passing', () => {
  const a = open('arcade','duel');
  const disconnected = play(a,'ro');
  expect(disconnected,'Needs a ring   •   Move Left');
  expect(disconnected,'Player 1 to plant');
  const occupied = play(a,'ldo');
  expect(occupied,'Player 1 to plant');
  expect(occupied,'Tile already taken.');
  expect(occupied,'Needs a ring   •   Move Up');
  expect(play(a,'ro'),'Player 2 to plant');
});
test('duel supports either winner, pearl points, ties and alternating rematches', () => {
  for (const [opening,result] of [['rd','Player 1 wins!'],['dd','Player 2 wins!'],['','Shared reef!']]) {
    const a = open('arcade','duel');
    const end = play(a,opening+'o'.repeat(20));
    expect(end,result);
    expect(end,'OK   Rematch');
    assert.ok(Number(end[6])>11 && Number(end[8])>11);
    const replay = play(a,'o');
    expect(replay,'Player 2 to plant');
    assert.deepEqual(replay.slice(-4),['P1   CORAL','1','P2   BLOOM','1']);
  }
});

test('orbit crashes at excessive fall speed even on target with no drift', () => {
  const a = open('arcade','orbit');
  const end = play(a,'rrod');
  expect(end,'Hard landing');
  assert.equal(end[3],'0');
  assert.equal(end[5],'4');
});

test('duel previews a free gap tile and awards the next player a pearl', () => {
  const a = open('arcade','duel');
  const ready = play(a,'rdoooooo');
  expect(ready,'OK   Plant   +2');
  const coral = play(a,'o');
  assert.equal(Number(coral[8]),Number(ready[8])+2);
  expect(coral,'OK   Plant   +3');
  assert.equal(Number(play(a,'o')[10]),Number(coral[10])+3);
});
