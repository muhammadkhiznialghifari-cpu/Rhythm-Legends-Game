// Isolated regression checks: no browser storage, audio, or network is used.
// Run: node --test tests/round-lifecycle.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'RHYTHM LEGENDS.HTML'), 'utf8');

function functionSource(name) {
    const start = html.indexOf(`        function ${name}(`);
    assert.ok(start >= 0, `Missing function ${name}`);
    const rest = html.slice(start);
    const end = /^        }\r?$/m.exec(rest);
    assert.ok(end, `Missing end of ${name}`);
    return rest.slice(0, end.index + end[0].length);
}

test('Multiplayer lanes roll independently and a hold protects both lanes of its player', () => {
    const { c } = fixture();
    c.game.mode = 'multi';
    const p1 = () => c.planArcadeSpawn(['A','D'], 20);
    const p2 = () => c.planArcadeSpawn(['ArrowLeft','ArrowRight'], 20);
    c.Math.random = () => 0;
    assert.equal(p1().key, 'A');
    assert.equal(p2().key, 'ArrowLeft');
    c.createNote('A',20,'p1');
    const hold = c.document.getElementById('l-A').children[0];
    hold.laneTop = 250; // 300 ms ahead of the next note
    assert.equal(p1().wait,150);
    assert.equal(p2().wait,0);
    hold.laneTop = 400;
    assert.equal(p1().key,'D'); // same key needs extra time to release
    hold.laneTop = 500;
    assert.equal(p1().key,'A');
    c.Math.random = () => 0.99;
    assert.equal(p1().key,'D');
    assert.equal(p2().key,'ArrowRight');
});

test('Faster notes cannot overtake a hold after a tempo change or pause', () => {
    for (const mode of ['classic','rank','survival','overclock','multi']) {
        for (const ldm of [true,false]) {
            const { c } = fixture();
            c.game.mode = mode;
            c._ldmActive = ldm;
            c.Math.random = () => 0.2;
            c.createNote('A',10,'p1');
            const hold = c.document.getElementById('l-A').children[0];
            const plan = () => c.planArcadeSpawn(['A','D'],20);
            hold.laneTop = 380; // old arrival in 800 ms vs 830 ms for the faster note
            assert.equal(plan().wait,420);
            c.now = 5000;
            assert.equal(plan().wait,420); // paused, the head hasn't moved
            hold.laneTop = 590;
            assert.equal(plan().key,'D');
            c.startArcadeHold(hold,780,5000);
            assert.equal(c.planArcadeSpawn(['A','D'],40).wait,35);
            c.now = 5040;
            assert.equal(c.planArcadeSpawn(['A','D'],40).key,'D');
        }
    }
});

function fixture() {
    const elements = new Map(), frames = new Map(), intervals = new Map(), timeouts = new Map();
    const storage = new Map();
    let nextId = 0;
    function element() {
        return {
            dataset: {}, style: { setProperty() {} }, children: [], parentNode: null, events: {},
            classList: { add() {}, remove() {}, toggle() {} },
            setAttribute() {},
            addEventListener(name, fn) { this.events[name] = fn; },
            getElementsByClassName(name) { return this.children.filter(n => n.className?.split(' ').includes(name)); },
            getBoundingClientRect() { return { top: this.top ?? 780 }; },
            appendChild(n) { this.children.push(n); n.parentNode = this; },
            remove() {
                if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(n => n !== this);
                this.parentNode = null;
            }
        };
    }
    const document = {
        body: element(), createElement: element,
        getElementById(id) { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
        querySelectorAll(selector) {
            if (selector === '.lane') return [...elements.values()].filter(e => e.className === 'lane');
            return selector === '.note' ? [...elements.values()].flatMap(e => e.children).filter(e => e.className?.includes('note')) : [];
        }
    };
    const noop = () => {};
    const c = {
        document, console, Math: Object.assign(Object.create(Math), { random: () => 0.5 }),
        Resonance: {seconds:90}, SONG_MISS_LIMITS: [25, 40, 70, 130],
        window: { innerHeight: 900 }, performance: { now: () => c.now || 0 },
        requestAnimationFrame(fn) { frames.set(++nextId, fn); return nextId; },
        cancelAnimationFrame(id) { frames.delete(id); },
        setInterval(fn) { intervals.set(++nextId, fn); return nextId; },
        clearInterval(id) { intervals.delete(id); },
        setTimeout(fn) { timeouts.set(++nextId, fn); return nextId; },
        clearTimeout(id) { timeouts.delete(id); },
        localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) },
        game: {
            state: 'INGAME', sessionId: 1, pressedKeys: new Set(['A']), menuStack: [],
            mode: 'classic', difficulty: 'EXPERT', lanes: 2, duration: 30, timeLeft: 30,
            isPaused: false, isEndless: false, score1: 1000, score2: 0, combo: 0,
            miss1: 0, miss2: 0, maxMiss: 25, rank: 'WARRIOR', stars: 0, immortalPoin: 0,
            highScore: 0, bestRankedScore: 0, bestSurvivalTime: 0, allTimeBest: 0,
            elapsedTime: 10, completedDiffs: [], player1Name: 'P1', player2Name: 'P2'
        },
        RANKS: ['WARRIOR','ELITE','MASTER','GRANDMASTER','EPIC','LEGEND','MYTHIC','IMMORTAL'],
        RANK_STARS_NEEDED: [3,3,4,5,6,8,10,Infinity],
        RANKED_STAR_POINTS: { DEBUT: { 2: 1 }, EXPERT: { 2: 2 }, INSANE: { 2: 3 } },
        IMMORTAL_POIN_TABLE: { 2: 5, 3: 8, 4: 12 }, IMMORTAL_POIN_PER_WIN: 5, MYTHIC_PENALTY_STARS: 2,
        currentLang: 'id', currentTheme: 'nebula', _ldmActive: true,
        _hudRafId: null, _hudDirty: false, _domCache: {},
        _lastGameConfig: null, _lbCache: { ranked: [], survival: [], ts: 10 },
        _t: () => ({ finished: 'FINISHED', limitMiss: 'FAILED', newHighScore: 'NEW RECORD' }),
        _getCurrentUser: () => 'tester', _getAccounts: () => ({tester: {completedDiffs: c.game.completedDiffs}}), _scheduleHUDUpdate: noop, checkGameOver: noop,
        playSFX: noop, showFeedback: noop, resetAmbientVisuals: noop,
        startArcadeMusic: noop, pauseArcadeMusic: noop, playArcadeMusic: noop, stopArcadeMusic: noop,
        getTempoProfile: () => ({ display: 'EXPERT' }), getModeLabel: x => x,
        getRankDisplayName: x => x, renderRankBadge: () => '', formatClock: String,
        saveAccountData() { c.saves = (c.saves || 0) + 1; },
        saveScoreToLeaderboard() { c.lbSaves = (c.lbSaves || 0) + 1; },
        saveSurvivalToLeaderboard: noop, syncLeaderboardRank: noop,
        showMenu(markup) { c.markup = markup; }, showToast: noop,
        initMainMenu() { c.game.state = 'MENU'; },
        showRankedOverview() { c.overviewShown = true; },
        pickRankedKeys: noop, showSurvivalSetup: noop,
        confirm: () => true, getUnlockProgressText: () => 'Locked',
        getRankedDiffOptions(rank) { return rank === 'GRANDMASTER' ? ['EXPERT','INSANE','IMPOSSIBLE'] : ['DEBUT','EXPERT','INSANE','IMPOSSIBLE']; },
        showLoadingScreen(fn) { c.loadingDone = fn; },
        _doStartGameplaySession() { c.started = (c.started || 0) + 1; },
        spawnNotes: noop, setupLanes: noop, setBackgroundTheme: noop, applyTempoProfile: noop,
        updateHUD: noop, updateIngameTimerBar: noop, spawnIngameParticles: noop
    };
    c.keybindLabel = key => key;
    c.getBoundLane = key => key;
    c.finishSongHold = noop;
    c.finishArcadeHold = noop;
    vm.createContext(c);
    for (const name of ['clearGameplayInput','pauseForLostFocus','resetRoundStats','getPlayerStats',
        'getPlayerMultiplier','recordPlayerHit','recordPlayerMiss','getPlayerAccuracy','escapeGameText','renderPvpStats',
        'arcadeHitTarget','planArcadeSpawn','handleGameplayKeyDown','applyGhostHitPenalty','createLaneElement','renderPauseMenu','cancelResumeCountdown','togglePause',
        'cleanupAllNotes','stopGameplayActivity','saveLastGameConfig','endGame',
        'hasEliteModeAccess','recordClassicEliteRound','calculateMaxMiss','validateGameplayAccess',
        'playAgain','resetRank','createNote','arcadeHoldDuration','updateArcadeHoldTail','advanceArcadeHold','startArcadeHold','finishArcadeHold','startTimer','startGameplaySession','resetIngame','exitToMenu']) {
        vm.runInContext(functionSource(name), c);
    }
    function tick(time) {
        const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(fn => fn(time));
    }
    return { c, elements, frames, intervals, timeouts, storage, tick };
}

test('Both inline scripts compile', () => {
    const scripts = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.equal(scripts.length, 2);
    scripts.forEach(m => new vm.Script(m[1]));
});

for (const reason of ['finished','limitMiss']) test(`Classic completion: ${reason}`, () => {
    const { c } = fixture(); c.endGame(reason);
    assert.equal(c.game.completedDiffs.includes('EXPERT'), reason === 'finished');
    assert.equal(c.game.state, 'ENDSCREEN');
    assert.ok(c.markup.includes(reason === 'finished' ? 'FINISHED' : 'FAILED'));
    assert.ok(c.markup.includes('NEW RECORD'));
    assert.equal('scoreDisplay' in c, false);
});

test('Ranked rewards and saves happen only once', () => {
    const { c } = fixture(); c.game.mode = 'rank';
    c.endGame('finished'); c.endGame('finished');
    assert.equal(c.game.stars, 1); assert.equal(c.lbSaves, 1); assert.equal(c.saves, 1);
});
test('A clean 98% win carries a spare star through promotion', () => {
    const {c}=fixture();
    Object.assign(c.game,{mode:'rank',stars:4,lanes:4});
    c.RANK_STARS_NEEDED[0]=5;
    c.game.stats1={perfect:96,good:4,noteMiss:0,ghost:0,maxCombo:100};
    c.endGame('finished');
    assert.equal(c.game.rank,'ELITE');
    assert.equal(c.game.stars,1);
});
test('Immortal points happen only once', () => {
    const { c } = fixture(); Object.assign(c.game, { mode: 'rank', rank: 'IMMORTAL', lanes: 4 });
    c.endGame('finished'); c.endGame('finished'); assert.equal(c.game.immortalPoin, 10);
});
test('Mythic defeat penalty happens only once', () => {
    const { c } = fixture(); Object.assign(c.game, { mode: 'rank', rank: 'MYTHIC', stars: 5 });
    c.endGame('limitMiss'); c.endGame('limitMiss'); assert.equal(c.game.stars, 3);
});
test('Exit or reset reasons cannot award a win', () => {
    const { c } = fixture(); c.game.mode = 'rank'; c.endGame('exit'); c.endGame('reset');
    assert.equal(c.game.stars, 0); assert.equal(c.saves, undefined);
});

for (const ldm of [true, false]) {
    test(`Hit note cancels latest frame, LDM=${ldm}`, () => {
        const { c, frames, elements, tick } = fixture(); c._ldmActive = ldm;
        c.createNote('A', 7, 'p1'); tick(0); tick(16);
        const note = elements.get('l-A').children[0];
        assert.equal(frames.size, 1); note.remove(); assert.equal(frames.size, 0);
        tick(32); assert.equal(frames.size, 0);
    });
    test(`End clears notes, input and jobs, LDM=${ldm}`, () => {
        const { c, frames, intervals, timeouts, elements, tick } = fixture(); c._ldmActive = ldm;
        c.createNote('A', 7, 'p1'); tick(0); tick(16); c.startTimer();
        c.game.spawnTimer = c.setTimeout(() => {});
        c.game.startTimerId = c.setTimeout(() => {});
        c.endGame('finished');
        assert.equal(frames.size, 0); assert.equal(intervals.size, 0); assert.equal(timeouts.size, 0);
        assert.equal(elements.get('l-A').children.length, 0); assert.equal(c.game.pressedKeys.size, 0);
    });
    test(`Note from stale session stops itself, LDM=${ldm}`, () => {
        const { c, frames, tick } = fixture(); c._ldmActive = ldm;
        c.createNote('A', 7, 'p1'); ++c.game.sessionId; tick(16); assert.equal(frames.size, 0);
    });
}

test('Replay rechecks new rank difficulty after promotion', () => {
    const { c } = fixture(); Object.assign(c.game, { mode: 'rank', rank: 'MASTER', stars: 3, difficulty: 'DEBUT', completedDiffs: ['NOOB','PRO','HACKER'] });
    c.endGame('finished'); assert.equal(c.game.rank, 'GRANDMASTER'); c.playAgain();
    assert.equal(c.overviewShown, true); assert.equal(c.loadingDone, undefined);
});
test('Every Ranked rank and difficulty uses 25 misses regardless of a previous limit', () => {
    const { c } = fixture();
    for (const rank of ['WARRIOR','ELITE','MASTER','GRANDMASTER','EPIC','LEGEND','MYTHIC','IMMORTAL']) {
        for (const difficulty of ['DEBUT','ELITE','EXPERT','INSANE','IMPOSSIBLE']) {
            Object.assign(c.game, { mode:'rank', rank, difficulty, lanes:4, maxMiss:999999 });
            assert.equal(c.calculateMaxMiss(), 25, `${rank} ${difficulty}`);
        }
    }
});
test('Valid ranked replay recalculates miss cap', () => {
    const { c } = fixture(); Object.assign(c.game, { mode: 'rank', difficulty: 'EXPERT', completedDiffs: ['DEBUT','ELITE','EXPERT'] });
    c.endGame('finished'); c._lastGameConfig.maxMiss = 999999; c.playAgain();
    assert.equal(c.game.maxMiss, 25); assert.equal(c.game.duration,90); assert.equal(c.game.state, 'LOADING');
    assert.equal(c.game.lanes,4);
    c.loadingDone(); assert.equal(c.started, 1);
});
test('Locked modes are checked at start, including legacy difficulty names', () => {
    const { c } = fixture(); c.game.mode = 'rank'; c.game.state = 'MENU';
    c.startGameplaySession(); assert.equal(c.loadingDone, undefined);
    c.game.completedDiffs = ['PRO']; c.startGameplaySession();
    assert.equal(c.game.state, 'LOADING');
});
test('One Classic ELITE result unlocks all three modes for its account only', () => {
    const { c } = fixture();
    const accounts = { tester: {}, other: {} };
    let user = 'tester';
    c._getCurrentUser = () => user;
    c._getAccounts = () => structuredClone(accounts);
    c._saveAccounts = value => Object.assign(accounts, value);
    for (const mode of ['song', 'rank', 'survival']) {
        c.game.mode = mode;
        assert.equal(c.validateGameplayAccess(), false);
    }
    Object.assign(c.game, { state: 'INGAME', mode: 'classic', difficulty: 'ELITE', classicEliteRoundUser: 'tester' });
    user = 'other';
    c.recordClassicEliteRound();
    assert.equal(c.hasEliteModeAccess(), false);
    user = 'tester';
    c.endGame('limitMiss');
    for (const mode of ['song', 'rank', 'survival']) {
        Object.assign(c.game, { mode, difficulty: 'DEBUT', lanes: 2 });
        assert.equal(c.validateGameplayAccess(), true);
    }
    for (const account of ['other', null]) {
        user = account;
        assert.equal(c.hasEliteModeAccess(), false);
    }
});
test('Double start and stale loading callback cannot start multiple rounds', () => {
    const { c } = fixture(); c.game.state = 'MENU'; c.startGameplaySession();
    const id = c.game.sessionId; c.startGameplaySession(); assert.equal(c.game.sessionId, id);
    ++c.game.sessionId; c.loadingDone(); assert.equal(c.started, undefined);
});
test('Reset rank preserves unrelated records and settings', () => {
    const { c, storage } = fixture();
    for (const key of ['rl_accounts','theme','lang','rl_survival_lb','gacha_guest_spent']) storage.set(key, 'keep');
    Object.assign(c.game, { rank: 'MYTHIC', stars: 5, immortalPoin: 100, bestRankedScore: 123, completedDiffs: ['EXPERT'] });
    c.resetRank(); assert.equal(c.game.rank, 'WARRIOR'); assert.equal(c.game.stars, 0); assert.equal(c.game.immortalPoin, 0);
    assert.equal(c.game.bestRankedScore, 123); assert.equal(c.game.completedDiffs[0], 'EXPERT');
    for (const key of ['rl_accounts','theme','lang','rl_survival_lb','gacha_guest_spent']) assert.equal(storage.get(key), 'keep');
});
test('Cancelled rank reset changes nothing', () => {
    const { c, storage } = fixture(); c.confirm = () => false; c.game.rank = 'MYTHIC'; c.resetRank();
    assert.equal(c.game.rank, 'MYTHIC'); assert.equal(storage.size, 0);
});
test('Timer replaces old interval and ignores callbacks from old sessions', () => {
    const { c, intervals } = fixture(); c._dom = id => c.document.getElementById(id);
    c.startTimer(); const oldTick = [...intervals.values()][0]; c.startTimer();
    assert.equal(intervals.size, 1); ++c.game.sessionId; oldTick(); assert.equal(c.game.timeLeft, 30);
});
test('Restart cleans old note and timer without granting rewards', () => {
    const { c, elements, intervals, tick } = fixture();
    c.createNote('A', 7, 'p1'); tick(0); c.startTimer(); c.resetIngame();
    assert.equal(elements.get('l-A').children.length, 0); assert.equal(intervals.size, 1);
    assert.equal(c.game.score1, 0); assert.equal(c.game.state, 'INGAME'); assert.equal(c.lbSaves, undefined);
});
test('Exit applies Mythic penalty once and clears callbacks', () => {
    const { c, frames, intervals } = fixture(); Object.assign(c.game, { mode: 'rank', rank: 'MYTHIC', stars: 5 });
    c.createNote('A', 7, 'p1'); c.startTimer(); c.exitToMenu(); c.exitToMenu();
    assert.equal(c.game.stars, 3); assert.equal(c.game.state, 'MENU');
    assert.equal(frames.size, 0); assert.equal(intervals.size, 0); assert.equal(c.lbSaves, undefined);
});

for (const action of ['resetIngame', 'exitToMenu']) test(`Late startup cannot revive a round after ${action}`, () => {
    const { c, timeouts, intervals } = fixture();
    vm.runInContext(functionSource('_doStartGameplaySession'), c);
    c._doStartGameplaySession();
    assert.equal(c.game.isPaused, false);
    const lateStart = [...timeouts.values()][0];
    c[action]();
    const jobsAfterAction = intervals.size;
    lateStart();
    assert.equal(intervals.size, jobsAfterAction);
    assert.equal(c.game.state, action === 'exitToMenu' ? 'MENU' : 'INGAME');
});
test('Classic without a score or an account does not record a completion', () => {
    const { c } = fixture(); c.game.score1 = 0; c.endGame('finished');
    assert.equal(c.game.completedDiffs.length, 0);
    c.game.state = 'INGAME'; c.game.score1 = 1000; c._getCurrentUser = () => null;
    c.endGame('finished'); assert.equal(c.game.completedDiffs.length, 0);
});

function inputFixture() {
    const f = fixture(); const { c, elements } = f;
    c.game.mode = 'multi'; c.game.pressedKeys.clear(); c.resetRoundStats();
    for (const key of ['A','D','ArrowLeft','ArrowRight']) elements.set(`l-${key}`, c.createLaneElement(key));
    f.hit = (key, top = 780, special) => {
        c.createNote(key, 7, key.startsWith('Arrow') ? 'p2' : 'p1');
        const note = elements.get(`l-${key}`).children.at(-1); note.laneTop = top;
        if (special) note.dataset[special] = '1';
        c.handleGameplayKeyDown({ key, preventDefault() {} });
        c.game.pressedKeys.delete(key);
        return note;
    };
    return f;
}

test('P2 earns its own combo multiplier and P1 cannot borrow it', () => {
    const { c, hit } = inputFixture(); c.game.score1 = 0;
    for (let i = 0; i < 11; i++) hit('ArrowLeft');
    assert.equal(c.game.score2, 11500); assert.equal(c.game.combo2, 11); assert.equal(c.game.combo, 0);
    hit('A'); assert.equal(c.game.score1, 1000); assert.equal(c.game.combo2, 11);
    assert.equal(c.game.stats2.maxCombo, 11);
});
test('P1 multiplier does not increase P2 GOOD or special note points', () => {
    const { c, hit } = inputFixture(); c.game.score1 = 0;
    for (let i = 0; i < 10; i++) hit('A');
    hit('ArrowLeft', 860); hit('ArrowRight', 780, 'golden');
    assert.equal(c.game.score2, 3500); assert.equal(c.game.stats2.good, 1); assert.equal(c.game.stats2.perfect, 1);
    assert.equal(c.game.combo, 10); assert.equal(c.game.combo2, 2);
});
test('Ghost hit resets only the responsible player and keeps best combo', () => {
    const { c, hit } = inputFixture(); hit('A'); hit('ArrowLeft');
    c.applyGhostHitPenalty('ArrowRight');
    assert.equal(c.game.combo, 1); assert.equal(c.game.combo2, 0);
    assert.equal(c.game.miss2, 2); assert.equal(c.game.stats2.ghost, 1); assert.equal(c.game.stats2.maxCombo, 1);
    c.applyGhostHitPenalty('D'); assert.equal(c.game.combo, 0); assert.equal(c.game.stats1.ghost, 1);
});
for (const ldm of [true, false]) test(`Automatic missed note updates the correct player, LDM=${ldm}`, () => {
    const { c, tick } = inputFixture(); c._ldmActive = ldm;
    c.game.combo = 8; c.game.combo2 = 6;
    c.createNote('ArrowLeft', 10000, 'p2'); tick(0); tick(50);
    assert.equal(c.game.combo, 8); assert.equal(c.game.combo2, 0);
    assert.equal(c.game.miss2, 1); assert.equal(c.game.stats2.noteMiss, 1);
});
test('Accuracy distinguishes weighted miss penalties from note counts', () => {
    const { c } = inputFixture();
    c.recordPlayerHit('p1', 'perfect', 1000); c.recordPlayerHit('p1', 'good', 500);
    c.recordPlayerMiss('p1', 5); c.recordPlayerMiss('p1', 2, true);
    assert.equal(c.game.miss1, 7); assert.equal(c.game.stats1.noteMiss, 1);
    assert.equal(c.getPlayerAccuracy('p1'), 37.5); assert.equal(c.getPlayerAccuracy('p2'), 0);
});
test('Keyboard repeat, inactive state and paused state cannot score', () => {
    const { c } = inputFixture(); c.createNote('A', 7, 'p1');
    const before = c.game.score1;
    c.handleGameplayKeyDown({ key: 'a', repeat: true });
    c.game.isPaused = true; c.handleGameplayKeyDown({ key: 'a' });
    c.game.isPaused = false; c.game.state = 'MENU'; c.handleGameplayKeyDown({ key: 'a' });
    assert.equal(c.game.score1, before); assert.equal(c.game.stats1.perfect, 0);
});
test('Held key is not scored twice, arrows prevent page scrolling', () => {
    const { c } = inputFixture(); let prevented = 0;
    c.createNote('ArrowLeft', 7, 'p2');
    c.document.getElementById('l-ArrowLeft').children[0].laneTop = 780;
    const event = { key: 'ArrowLeft', preventDefault() { prevented++; } };
    c.handleGameplayKeyDown(event); c.handleGameplayKeyDown(event);
    assert.equal(c.game.score2, 1000); assert.equal(c.game.miss2, 0); assert.equal(prevented, 2);
});
test('Typing and modifier shortcuts do not trigger gameplay', () => {
    const { c } = inputFixture(); c.createNote('A', 7, 'p1'); const before = c.game.score1;
    c.handleGameplayKeyDown({ key: 'a', target: { tagName: 'INPUT' } });
    c.handleGameplayKeyDown({ key: 'a', ctrlKey: true });
    assert.equal(c.game.score1, before); assert.equal(c.game.pressedKeys.size, 0);
});
test('Touch and keyboard share scoring, touchcancel releases lane', () => {
    const { c, elements, hit } = inputFixture(); c.game.score1 = 0;
    hit('A'); c.createNote('ArrowLeft', 7, 'p2'); const lane = elements.get('l-ArrowLeft');
    lane.children[0].laneTop = 780;
    lane.events.touchstart({ preventDefault() {} });
    assert.equal(c.game.score1, c.game.score2); assert.ok(c.game.pressedKeys.has('ArrowLeft'));
    lane.events.touchcancel(); assert.equal(c.game.pressedKeys.has('ArrowLeft'), false);
    lane.events.touchstart({ preventDefault() {} });
    lane.events.touchend({ preventDefault() {}, targetTouches: [{}] });
    assert.equal(c.game.pressedKeys.has('ArrowLeft'), true);
    lane.events.touchend({ preventDefault() {}, targetTouches: [] });
    assert.equal(c.game.pressedKeys.has('ArrowLeft'), false);
});
test('Focus loss pauses and cancels a pending resume countdown', () => {
    const { c, timeouts } = inputFixture(); c.game.pressedKeys.add('A'); c.pauseForLostFocus();
    assert.equal(c.game.isPaused, true); assert.equal(c.game.pressedKeys.size, 0);
    c.pauseForLostFocus(); assert.equal(c.game.isPaused, true);
    c.togglePause(); assert.equal(c.game.isPaused, true);
    const pending = c.game.resumeTimer;
    assert.ok(timeouts.has(pending));
    c.pauseForLostFocus();
    assert.equal(timeouts.has(pending), false);
    assert.equal(c.game.isPaused, true);
});

test('Late timer tick catches up and excludes the exact pause duration', () => {
    const { c, intervals, timeouts } = fixture();
    c.game.duration = c.game.timeLeft = 30; c.game.elapsedTime = 0;
    c._dom = id => c.document.getElementById(id);
    c.startTimer(); const tick = [...intervals.values()][0];
    c.now = 4350; tick(); assert.equal(c.game.timeLeft, 26);
    c.togglePause(); c.now = 22000; tick(); assert.equal(c.game.timeLeft, 26);
    c.togglePause(); const resume = timeouts.get(c.game.resumeTimer);
    c.now += 2999; tick(); assert.equal(c.game.timeLeft, 26);
    c.now += 1; resume(); assert.equal(c.game.isPaused, false);
    c.now += 700; tick(); assert.equal(c.game.timeLeft, 25);
});

test('A storage error still presents the completed round with a save warning', () => {
    const { c } = fixture();
    c.console = { warn() {} };
    c.localStorage.setItem = () => { throw Error('quota'); };
    c.endGame('finished');
    assert.equal(c.game.state, 'ENDSCREEN');
    assert.ok(c.markup.includes('FINISHED'));
    assert.ok(c.markup.includes('gagal disimpan'));
});

test('Arcade hold tails represent the same duration at different note speeds in both display modes', () => {
    for (const lowDetail of [true, false]) {
        for (const speed of [7, 28]) {
            const { c, elements, tick } = fixture();
            c._ldmActive = lowDetail;
            c.Math.random = () => 0.2;
            c.createNote('A', speed, 'p1');
            const note = elements.get('l-A').children[0];
            const lengths = [];
            note.style.setProperty = (name, value) => {
                if (name === '--hold-height') lengths.push(parseFloat(value));
            };
            c.now = 1000;
            c.startArcadeHold(note, 780, 1000);
            assert.equal(lengths.at(-1), note.pxPerMs * 300);
            c.now = 1150;
            tick(1150);
            assert.equal(lengths.at(-1), note.pxPerMs * 150);
            const before = c.game.score1;
            c.now = 1300;
            tick(1300);
            assert.equal(c.game.score1, before + 10000);
            assert.equal(note.parentNode, null);
        }
    }
});
test('A closer note can be hit before an older note on the same lane', () => {
    const { c, elements } = inputFixture();
    c.createNote('A', 7, 'p1'); c.createNote('A', 7, 'p1');
    const lane = elements.get('l-A'), [older, closer] = lane.children;
    older.laneTop = 685; closer.laneTop = 780;
    c.handleGameplayKeyDown({ key: 'a' });
    assert.deepEqual(lane.children, [older]); assert.equal(c.getPlayerStats('p1').perfect, 1);
});
test('Restart resets both players stats and keeps scores separate', () => {
    const { c, hit } = inputFixture(); hit('A'); hit('ArrowLeft'); c.resetIngame();
    assert.equal(c.game.score1, 0); assert.equal(c.game.score2, 0);
    assert.equal(c.game.combo, 0); assert.equal(c.game.combo2, 0);
    assert.equal(c.game.stats1.maxCombo, 0); assert.equal(c.game.stats2.perfect, 0);
});
test('PvP results show both statistics and escape names', () => {
    const { c, hit } = inputFixture(); c.game.player1Name = '<img src=x>';
    hit('A'); hit('ArrowLeft', 860); c.endGame('finished');
    assert.ok(c.markup.includes('Max combo')); assert.ok(c.markup.includes('Akurasi'));
    assert.ok(c.markup.includes('100.00%')); assert.ok(c.markup.includes('50.00%'));
    assert.ok(c.markup.includes('&lt;img src=x&gt;')); assert.equal(c.markup.includes('<img src=x>'), false);
});
test('Solo scoring still uses its original combo multiplier', () => {
    const { c, hit } = inputFixture(); c.game.mode = 'classic'; c.game.score1 = 0;
    for (let i = 0; i < 11; i++) hit('A');
    assert.equal(c.game.score1, 11500); assert.equal(c.game.combo, 11); assert.equal(c.game.combo2, 0);
});

for (const loser of [1, 2]) test(`Player ${loser} loses at miss limit even with a higher score`, () => {
    const { c } = inputFixture();
    c.game[`score${loser}`] = 50000; c.game[`miss${loser}`] = c.game.maxMiss;
    c.endGame('limitMiss');
    assert.ok(c.markup.includes(`<h1 style="font-size:2rem;">P${loser === 1 ? 2 : 1} MENANG!</h1>`));
    assert.equal(c.document.getElementById('word-feedback').style.opacity, '0');
});
test('PvP normal timeout still selects the highest score', () => {
    const { c } = inputFixture(); c.game.score1 = 1000; c.game.score2 = 2000;
    c.endGame('finished'); assert.ok(c.markup.includes('P2 MENANG!'));
});
