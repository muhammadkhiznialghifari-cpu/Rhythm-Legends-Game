// Account regression checks execute the HTML functions with isolated storage.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'RHYTHM LEGENDS.HTML'), 'utf8');
function source(name) {
    const start = html.indexOf(`        function ${name}(`);
    assert.ok(start >= 0, name);
    const rest = html.slice(start);
    const line = rest.split(/\r?\n/)[0];
    if (line.endsWith('}')) return line;
    const end = /^        }\r?$/m.exec(rest);
    assert.ok(end, name);
    return rest.slice(0, end.index + end[0].length);
}
function fixture() {
    const storage = new Map(), elements = new Map(), pending = [];
    const element = id => {
        if (!elements.has(id)) elements.set(id, { value: '', innerText: '', style: {}, classList: { add() {}, remove() {} } });
        return elements.get(id);
    };
    const noop = () => {};
    const c = {
        console, game: {}, currentLang: 'id', _accSelectedUser: 'Alice',
        window: {}, RANK_STARS_NEEDED: [3, 3, 4, 5, 6, 8, 10, Infinity],
        getRankDisplayName: x => x, rankEmblem: () => '', showMenu: () => {},
        RANKS: ['WARRIOR', 'ELITE', 'MASTER', 'GRANDMASTER', 'EPIC', 'LEGEND', 'MYTHIC', 'IMMORTAL'],
        _lbCache: { ranked: [], survival: [], ts: Date.now() }, LB_CACHE_TTL: 30000,
        gachaOwner: 'old', spamOwner: 'old', gachaGeneration: 0,
        gachaAuto: true, gachaRunning: true, spamActive: true, spamKeyPressed: {}, spamMousePressed: true,
        document: { getElementById: element, removeEventListener: noop },
        localStorage: {
            getItem: k => storage.get(k) ?? null,
            setItem(k, v) {
                if (c.failKey === k) { c.failKey = null; throw new Error('quota'); }
                storage.set(k, String(v));
            },
            removeItem: k => storage.delete(k)
        },
        _t: () => ({ accWrongPass: 'wrong', accUserTaken: 'taken', accNotFound: 'missing', accUserInvalid: 'invalid' }),
        _getUsernameQuota: () => ({ count: 0 }), _updateUsernameQuota: noop,
        updateAccountIndicator: noop, closeAccountModal: noop, initMainMenu: noop, showToast: noop,
        filterAccountList: noop, switchAccTab: noop,
        handleSpamKey: noop, handleSpamKeyUp: noop,
        setTimeout: fn => pending.push(fn),
        onlineLbEnabled: true,
        fetchOnlineLB: fn => { c.rankedDone = fn; }, fetchOnlineSurvivalLB: fn => { c.survivalDone = fn; }
    };
    vm.createContext(c);
    for (const name of ['_hashPass', '_getAccounts', '_saveAccounts', '_getCurrentUser', '_setCurrentUser',
        'resetAccountState', 'getMiniGameOwner', 'stopAccountMiniGames', 'commitAccountChanges',
        'miniGameStorageChanges', 'loadAccountData', 'saveAccountData', 'doLogout', 'doChangeUsername',
        'doDeleteAccount', 'doCreateAccount', 'sanitizeLeaderboard', '_getLB', '_saveLB', '_getSurvivalLB',
        '_saveSurvivalLB', 'compareRanked', 'invalidateLeaderboardCache', '_mergeLBData', '_fetchAndCacheLB', 'escapeGameText']) {
        vm.runInContext(source(name), c);
    }
    const accounts = {
        Alice: { passwordHash: c._hashPass('abc'), rank: 'MASTER', stars: 2, highScore: 450, bestRankedScore: 350, bestSurvivalTime: 80, allTimeBest: 450, completedDiffs: ['EXPERT'] },
        Bob: { passwordHash: c._hashPass('def'), rank: 'ELITE', stars: 1, highScore: 40, completedDiffs: [] }
    };
    storage.set('rl_accounts', JSON.stringify(accounts));
    storage.set('rl_current_user', 'Alice');
    for (const key of ['rl_leaderboard', 'rl_survival_lb']) storage.set(key, JSON.stringify([{ username: 'Alice', score: 450, seconds: 80 }, { username: 'Bob', score: 40, seconds: 10 }]));
    storage.set('spam_account:Alice_score', '11');
    storage.set('gacha_account:Alice_spent', '7');
    storage.set('spam_guest_score', '88');
    storage.set('theme', 'fantasy');
    c.loadAccountData('Alice');
    return { c, storage, element, accounts, pending };
}

test('Logout clears all profile state and mirrors while retaining saved account and guest data', () => {
    const { c, storage } = fixture();
    c.game.highScore = 999;
    c.doLogout();
    assert.equal(c._getCurrentUser(), null);
    assert.equal(c.game.rank, 'WARRIOR');
    assert.equal(c.game.completedDiffs.length, 0);
    for (const key of ['stars', 'immortalPoin', 'highScore', 'bestRankedScore', 'bestSurvivalTime', 'allTimeBest']) {
        assert.equal(c.game[key], 0, key); assert.equal(storage.get(key), '0', key);
    }
    assert.equal(c._getAccounts().Alice.highScore, 999);
    assert.equal(storage.get('spam_guest_score'), '88');
    assert.equal(c.spamActive, false); assert.equal(c.gachaOwner, null);
    c._setCurrentUser('Bob'); c.loadAccountData('Bob');
    assert.equal(c.game.highScore, 40); assert.equal(c.game.bestSurvivalTime, 0);
    c.loadAccountData('Alice'); assert.equal(c.game.highScore, 999);
});

test('Rename moves both boards and owned data, preserving other accounts and guest data', () => {
    const { c, storage, element } = fixture();
    element('acc-edit-new-user').value = 'New / Name'; element('acc-edit-user-pass').value = 'abc';
    c.doChangeUsername();
    assert.equal(c._getCurrentUser(), 'New / Name');
    assert.equal(c._getAccounts().Alice, undefined);
    assert.equal(c._getAccounts()['New / Name'].highScore, 450);
    for (const board of [c._getLB(), c._getSurvivalLB()]) assert.deepEqual(Array.from(board, e => e.username), ['New / Name', 'Bob']);
    assert.equal(storage.get('spam_account:New%20%2F%20Name_score'), '11');
    assert.equal(storage.has('spam_account:Alice_score'), false);
    assert.equal(storage.get('gacha_account:New%20%2F%20Name_spent'), '7');
    assert.equal(storage.get('spam_guest_score'), '88');
    assert.equal(c._accSelectedUser, 'New / Name'); assert.equal(c._lbCache.ranked, null);
});

test('Failed rename restores every local key and leaves active account intact', () => {
    const { c, storage, element } = fixture(); const before = [...storage];
    element('acc-edit-new-user').value = 'New'; element('acc-edit-user-pass').value = 'abc';
    c.failKey = 'rl_survival_lb'; c.doChangeUsername();
    assert.deepEqual([...storage].sort(), before.sort());
    assert.match(element('acc-edit-user-error').innerText, /Gagal/);
    assert.equal(c._accSelectedUser, 'Alice');
});

test('Delete removes only selected local account data and resets all guest mirrors', () => {
    const { c, storage, element } = fixture();
    element('acc-delete-pass').value = 'abc'; c.doDeleteAccount();
    assert.equal(c._getAccounts().Alice, undefined); assert.ok(c._getAccounts().Bob);
    for (const board of [c._getLB(), c._getSurvivalLB()]) assert.deepEqual(Array.from(board, e => e.username), ['Bob']);
    assert.equal(storage.has('spam_account:Alice_score'), false);
    assert.equal(storage.has('gacha_account:Alice_spent'), false);
    assert.equal(storage.get('spam_guest_score'), '88'); assert.equal(storage.get('theme'), 'fantasy');
    assert.equal(c._getCurrentUser(), null); assert.equal(c.game.bestSurvivalTime, 0);
    assert.equal(c.game.completedDiffs.length, 0); assert.equal(c._lbCache.survival, null);
});

test('Failed delete restores account, records, mini-games and session', () => {
    const { c, storage, element } = fixture(); const before = [...storage];
    element('acc-delete-pass').value = 'abc'; c.failKey = 'highScore'; c.doDeleteAccount();
    assert.deepEqual([...storage].sort(), before.sort()); assert.equal(c.game.rank, 'MASTER');
});

for (const action of ['doChangeUsername', 'doDeleteAccount']) test(`${action} rejects wrong password without touching storage`, () => {
    const { c, storage, element } = fixture(); const before = [...storage];
    element('acc-edit-new-user').value = 'New'; element('acc-edit-user-pass').value = 'bad';
    element('acc-delete-pass').value = 'bad'; c[action]();
    assert.deepEqual([...storage], before);
});

test('Account names differing only by case are rejected consistently', () => {
    const { c, storage, element } = fixture(); const before = [...storage];
    element('acc-new-user').value = 'ALICE'; element('acc-new-pass').value = element('acc-new-pass2').value = 'abc';
    c.doCreateAccount(); assert.equal(element('acc-create-error').innerText, 'taken');
    element('acc-edit-new-user').value = 'BOB'; element('acc-edit-user-pass').value = 'abc';
    c.doChangeUsername(); assert.equal(element('acc-edit-user-error').innerText, 'taken');
    assert.deepEqual([...storage], before);
});

test('Guest and an account literally named guest have different mini-game storage', () => {
    const { c } = fixture();
    assert.equal(c.getMiniGameOwner(null), 'guest');
    assert.equal(c.getMiniGameOwner('guest'), 'account:guest');
    assert.notEqual(c.getMiniGameOwner('A/B'), c.getMiniGameOwner('A%2FB'));
});

test('Ranked merge keeps the newest rank after a demotion and the best previous score', () => {
    const { c } = fixture();
    const [row] = c._mergeLBData([{username:'Bob',rank:'ELITE',score:100,ts:20}],
        [{username:'Bob',rank:'MASTER',score:140,ts:10}], 'ranked');
    assert.equal(row.rank,'ELITE'); assert.equal(row.score,140);
});

test('Malformed stored containers and profile numbers cannot break profile loading', () => {
    const { c, storage } = fixture();
    for (const value of ['null', '[]', '1', 'broken']) {
        storage.set('rl_accounts', value); assert.equal(Object.keys(c._getAccounts()).length, 0);
        storage.set('rl_leaderboard', value); assert.equal(c._getLB().length, 0);
    }
    storage.set('rl_accounts', JSON.stringify({ Alice: { rank: '<x>', stars: -1, highScore: 'bad', completedDiffs: {} }, bad: null }));
    c.loadAccountData('Alice'); assert.equal(c.game.rank, 'WARRIOR'); assert.equal(c.game.highScore, 0);
    assert.equal(c.game.stars, 0); assert.equal(c.game.completedDiffs.length, 0);
});

test('Account dictionary safely stores names that match object prototype properties', () => {
    const { c, element } = fixture();
    element('acc-new-user').value = '__proto__'; element('acc-new-pass').value = element('acc-new-pass2').value = 'abc';
    c.doCreateAccount(); assert.equal(c._getAccounts().__proto__.passwordHash, c._hashPass('abc'));
    assert.equal(c._getAccounts().Alice.highScore, 450);
});

test('Old online responses cannot refill or render cache after local changes', () => {
    const { c } = fixture(); c.invalidateLeaderboardCache(); let renders = 0;
    c._fetchAndCacheLB(() => renders++); assert.equal(renders, 1);
    c._saveLB([]); c.rankedDone([{ username: 'Alice', score: 999 }]); c.survivalDone([]);
    assert.equal(renders, 1); assert.equal(c._lbCache.ranked, null);
});

test('Remote leaderboard data has safe numeric fields and display names are escaped', () => {
    const { c } = fixture();
    const lb = c._mergeLBData([], [null, {}, { username: '<img src=x>', score: 'bad', rank: '<x>', seconds: -5 }], 'ranked');
    assert.equal(lb.length, 1); assert.equal(lb[0].score, 0); assert.equal(lb[0].seconds, 0);
    assert.equal(lb[0].rank, 'WARRIOR'); assert.equal(c.escapeGameText(lb[0].username), '&lt;img src=x&gt;');
});

test('Both leaderboard tabs render escaped names in podium and remaining rows', () => {
    const { c, storage, element } = fixture();
    const rows = Array.from({ length: 4 }, (_, i) => ({ username: '<img src=x>' + i, score: 100 - i, seconds: 100 - i }));
    storage.set('rl_leaderboard', JSON.stringify(rows)); storage.set('rl_survival_lb', JSON.stringify(rows));
    c.invalidateLeaderboardCache(); c.onlineLbEnabled = false;
    vm.runInContext(source('showLeaderboard'), c); c.showLeaderboard();
    for (const tab of ['ranked', 'survival']) {
        c.window._lbSwitchTab(tab);
        const markup = element('lb-unified-content').innerHTML;
        assert.equal(markup.includes('<img src=x>'), false);
        for (let i = 0; i < 4; i++) assert.ok(markup.includes('&lt;img src=x&gt;' + i));
    }
});

test('Changing accounts cancels pending mini-game work before it can change another profile', () => {
    const { c, pending, storage } = fixture();
    c.gachaOwner = c.getMiniGameOwner(); c.gachaRunning = false;
    c.gachaSpent = 0; c.gachaWon = 0; c.gachaHoki = 0; c.gachaRungkad = 0;
    c.updateGachaDisplay = () => {}; c.finalizeGacha = () => { throw new Error('stale finalize'); };
    vm.runInContext(source('drawGacha'), c); c.drawGacha();
    assert.equal(pending.length, 1);
    c.stopAccountMiniGames(); c._setCurrentUser('Bob'); c.loadAccountData('Bob');
    const before = [...storage]; pending.shift()();
    assert.equal(c.gachaWon, 0); assert.equal(c.gachaHoki, 0); assert.equal(c.gachaRungkad, 0);
    assert.deepEqual([...storage], before);
});
