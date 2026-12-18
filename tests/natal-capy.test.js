'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const read = (name) => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const season = read('assets/js/seasonal/capy-natal-2026.js');
const components = read('components.js');
const shell = components.slice(components.indexOf('(function capyNatalShell()'), components.indexOf('const Components = {'));

function clock(instant) {
    let now = Date.parse(instant);
    let active;
    let timer;
    let pageshow;
    vm.runInNewContext(season, {
        Date: {now: () => now, parse: Date.parse},
        document: {documentElement: {toggleAttribute(name, value) {assert.equal(name, 'data-capy-natal'); active = value;}}},
        window: {setTimeout(cb, ms) {timer = {cb, ms}}, clearTimeout() {timer = undefined}, addEventListener(type, cb) {assert.equal(type, 'pageshow'); pageshow = cb;}}
    });
    return {active: () => active, timer: () => timer, advance(ms) {now += ms; timer.cb();}, restore(when) {now = Date.parse(when); pageshow();}};
}
test('Christmas Campaign activates and expires in Campo Grande, including open pages', () => {
    const initial = clock('2026-12-16T23:59:59-04:00');
    assert.equal(initial.active(), false);
    initial.advance(1000);
    assert.equal(initial.active(), true);
    const x = clock('2026-12-25T23:59:59-04:00');
    assert.equal(x.active(), true);
    assert.equal(x.timer().ms, 1000);
    x.advance(1000);
    assert.equal(x.active(), false);
    assert.equal(x.timer(), undefined);
    const restored = clock('2026-12-21T15:00:00-04:00');
    restored.restore('2026-12-26T00:00:00-04:00');
    assert.equal(restored.active(), false);
});
test('shared skin waits for the DOM and only touches student-facing shells', () => {
    for (const [url, hasNav, expected] of [['/learn.html',true,2],['/classes.html',true,2],['/lessons.html',true,2],['/admin.html',true,0],['/account.html',true,0],['/4_Login_Capy_Yara_Welcomes_You.html',true,0],['/blank.html',false,0]]) {
        const inserts = [];
        let ready;
        vm.runInNewContext(shell,{
            window:{location:{pathname:url}},
            document:{readyState:'loading',createElement:(tag)=>({tag}),head:{appendChild:(el)=>inserts.push(el.tag)},getElementById:()=>hasNav,addEventListener:(type,cb)=>{assert.equal(type,'DOMContentLoaded');ready=cb}}
        });
        assert.equal(inserts.length,0);
        ready?.();
        assert.equal(inserts.length,expected,url);
    }
});
test('cartinha and CTA use existing Capy contact, no app API or claims of a price discount', () => {
    const landing = read('landing.html');
    const page = read('natal.html');
    const n = landing.match(/https:\/\/wa\.me\/(\d+)/)[1];
    assert.equal([...page.matchAll(/https:\/\/wa\.me\/(\d+)/g)].length,3);
    assert.ok([...page.matchAll(/https:\/\/wa\.me\/(\d+)/g)].every(x=>x[1]===n));
    assert.match(page,/Querido<br> Papai Noel…/); assert.match(page,/Fui bonzinho este ano/);
    assert.match(read("assets/css/pages/natal-capy.css"), /prefers-reduced-motion:reduce/);
    assert.match(page, /data-cn-snow/);
    assert.match(page, /capy-noel-sleigh.webp/);
    assert.match(page,/Uma aula grátis com um professor/);
    assert.match(page,/Um mês grátis na plataforma Capy/);
    assert.match(page,/100% personalizado/);
    assert.match(landing,/capy-seasonal-link" href="\/natal.html"/);
    assert.match(read('assets/css/seasonal/capy-natal-2026.css'), /prefers-reduced-motion:no-preference/);
    assert.doesNotMatch(season,/localStorage|fetch\(|cookie|sessionStorage/);
});
