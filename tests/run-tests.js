/* Headless DOM regression tests for Personal Organizer Pro v3.0.
 * Run: npm test  (from the tests/ directory)
 * No browser required; jsdom executes the real inline script from index.html.
 */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(e.message));
vc.on('error', e => errors.push(String(e)));
vc.sendTo(console, { omitJSDOMErrors: true });

const dom = new JSDOM(html, {
    url: 'https://example.test/',
    runScripts: 'dangerously',
    virtualConsole: vc,
    pretendToBeVisual: true
});
const w = dom.window;
const d = w.document;
const ev = expr => w.eval(expr);
const el = id => d.getElementById(id);

// --- browser APIs jsdom doesn't implement ---
w.confirm = () => true;
w.alert = () => {};
w.URL.createObjectURL = blob => { w.__lastBlob = blob; return 'blob:test'; };
w.URL.revokeObjectURL = () => {};
w.Notification = undefined;

let passed = 0, failed = 0;
function check(name, fn) {
    try { fn(); console.log('  \x1b[32m✓\x1b[0m ' + name); passed++; }
    catch (e) { console.log('  \x1b[31m✗\x1b[0m ' + name + '\n      ' + e.message); failed++; }
}
function eq(actual, expected, label) {
    const a = JSON.stringify(actual), b = JSON.stringify(expected);
    if (a !== b) throw new Error(`${label || 'value'}: expected ${b}, got ${a}`);
}
async function checkAsync(name, fn) {
    try { await fn(); console.log('  \x1b[32m✓\x1b[0m ' + name); passed++; }
    catch (e) { console.log('  \x1b[31m✗\x1b[0m ' + name + '\n      ' + e.message); failed++; }
}
function ok(value, label) { if (!value) throw new Error(label || 'expected truthy value'); }
function contains(haystack, needle, label) {
    if (!String(haystack).includes(needle)) throw new Error(`${label || 'string'} does not include "${needle}"`);
}

function waitForReady() {
    return new Promise(resolve => {
        if (ev('typeof appData') === 'object' && ev('dateFields.length') > 0) return resolve();
        w.addEventListener('load', () => setTimeout(resolve, 50));
        setTimeout(resolve, 800);
    });
}

async function main() {
    await waitForReady();

    console.log('\n1. Boot & data integrity');
    check('app boots without JavaScript errors', () => eq(errors, []));
    check('all data collections and new settings exist', () => {
        ['income', 'spending', 'todos', 'shopping', 'recurring'].forEach(k => ok(Array.isArray(ev(`appData.${k}`)), k));
        ok(ev('appData.settings.calendarMode === "ad"'));
        ok(ev('appData.settings.smartEntryEnabled === true'));
        ok(ev('typeof appData.settings.smartRules === "object"'));
    });
    check('every date input has an AD/BS picker', () => {
        const all = d.querySelectorAll('input[type="date"], input[type="datetime-local"]');
        ok(all.length >= 12, 'expected >=12 date inputs, got ' + all.length);
        eq(ev('dateFields.length'), all.length);
        for (const input of all) ok(input.dataset.calendarEnhanced === '1', 'not enhanced: ' + input.id);
    });
    check('Charts degrade gracefully without the CDN', () => {
        ev('updateDashboard()');
        ok(d.querySelector('.chart-fallback'), 'missing chart fallback note');
    });

    console.log('\n2. Bikram Sambat calendar (data/bs_calendar_2000_2199.csv)');
    check('all 2,400 month lengths match the CSV', () => {
        const rows = fs.readFileSync(path.join(__dirname, '..', 'data', 'bs_calendar_2000_2199.csv'), 'utf8').trim().split('\n').slice(1);
        eq(rows.length, 2400);
        rows.forEach((line, i) => {
            const [y, m, , , days] = line.split(',');
            const got = ev(`bsMonthDays(${Number(y)}, ${Number(m)})`);
            if (got !== Number(days)) throw new Error(`BS ${y}-${m}: expected ${days}, got ${got}`);
        });
    });
    check('AD <-> BS round-trip over the whole 200-year range', () => {
        for (let serial = 0; serial < 73000; serial += 37) {
            const ad = ev(`serialToAD(BS_ANCHOR_SERIAL + ${serial})`);
            const back = ev(`bsToAD(...(function(){const b=adToBS('${ad}');return [b.y,b.m,b.d];})())`);
            eq(back, ad, 'round-trip for ' + ad);
        }
    });
    check('today maps to BS 2083-08-25 and back', () => {
        eq(ev('adToBS("2026-12-11")'), { y: 2083, m: 8, d: 25, monthDays: 29 });
        eq(ev('bsToAD(2083, 8, 25)'), '2026-12-11');
        eq(ev('formatBS("2026-12-11", "iso")'), '2083-08-25');
        eq(ev('formatBS("2026-12-11", "nepali")'), 'मंसिर २५, २०८३');
    });
    check('invalid BS dates are rejected', () => {
        eq(ev('bsToAD(2083, 8, 30)'), null);
        eq(ev('bsToAD(1900, 1, 1)'), null);
        eq(ev('adToBS("1900-01-01")'), null);
    });
    check('BS month lengths are used for month-end arithmetic', () => {
        eq(ev('bsMonthDays(2083, 8)'), 29);
        eq(ev('bsToAD(2083, 8, 29)'), '2026-12-15');
        eq(ev('bsToAD(2083, 9, 1)'), '2026-12-16');
    });

    console.log('\n3. AD / BS date picker toggle');
    check('per-field toggle switches to BS and converts the value', () => {
        const input = el('incomeDate');
        const wrapper = input.closest('.date-field');
        const toggle = wrapper.querySelector('.date-mode-btn');
        toggle.click();
        ok(wrapper.classList.contains('hidden-ad'), 'native input not hidden');
        const field = ev(`dateFields.find(f => f.input.id === 'incomeDate')`);
        field.year.value = '2083'; field.month.value = '8';
        field.day.value = '25';
        ev(`onBsPickerChange(dateFields.find(f => f.input.id === 'incomeDate'))`);
        eq(input.value, '2026-12-11');
        toggle.click();
        ok(!wrapper.classList.contains('hidden-ad'));
    });
    check('global toggle switches every field and the display format', () => {
        ev("setCalendarMode('bs')");
        ok(ev("appData.settings.calendarMode === 'bs'"));
        ok(ev("dateFields.every(f => f.mode === 'bs')"));
        contains(ev('formatDate("2026-12-11")'), 'Mangsir 25, 2083');
        eq(el('calendarModeLabel').textContent, 'BS');
        eq(el('calendarModeSetting').value, 'bs');
        ev("setCalendarMode('ad')");
        eq(ev('formatDate("2026-12-11")'), 'Dec 11, 2026');
    });
    check('both-calendar display works', () => {
        ev('appData.settings.showBothDates = true; saveData();');
        const text = ev('formatDate("2026-12-11")');
        contains(text, 'Dec 11, 2026'); contains(text, 'Mangsir 25, 2083');
        ev('appData.settings.showBothDates = false; saveData();');
    });
    check('datetime-local reminders keep their time in BS mode', () => {
        const input = el('todoReminder');
        const field = ev(`dateFields.find(f => f.input.id === 'todoReminder')`);
        field.mode = 'bs';
        ev(`applyDateFieldMode(dateFields.find(f => f.input.id === 'todoReminder'))`);
        field.year.value = '2083'; field.month.value = '8'; field.day.value = '25'; field.time.value = '17:30';
        ev(`onBsPickerChange(dateFields.find(f => f.input.id === 'todoReminder'))`);
        eq(input.value, '2026-12-11T17:30');
    });

    console.log('\n4. Bug fixes');
    check('switchTab works when called programmatically (quick action buttons)', () => {
        ev("switchTab('income')");
        ok(el('income').classList.contains('active'));
        ok(d.querySelector('.nav-tab[data-tab="income"]').classList.contains('active'));
        ev("switchTab('dashboard')");
    });
    check('quick add validates amounts and uses the chosen date', () => {
        el('quickIncomeAmount').value = '-5';
        el('quickIncomeCategory').value = 'Salary';
        el('quickIncomeSource').value = 'Test';
        ev('quickAddIncome()');
        eq(ev('appData.income.length'), 0);
        el('quickIncomeAmount').value = '500';
        el('quickIncomeDate').value = '2026-12-01';
        ev('quickAddIncome()');
        eq(ev('appData.income.length'), 1);
        eq(ev('appData.income[0].date'), '2026-12-01');
        eq(ev('appData.income[0].amount'), 500);
        eq(el('quickIncomeAmount').value, '');
    });
    check('undo and redo actually restore both states', () => {
        const before = ev('appData.income.length');
        el('quickIncomeAmount').value = '250';
        el('quickIncomeCategory').value = 'Salary';
        el('quickIncomeSource').value = 'Second';
        ev('quickAddIncome()');
        eq(ev('appData.income.length'), before + 1);
        ev('undo()');
        eq(ev('appData.income.length'), before);
        ev('redo()');
        eq(ev('appData.income.length'), before + 1);
    });
    check('bulkDelete("todo") deletes tasks instead of crashing', () => {
        ev("appData.todos.push({id: 91001, title: 'A', category: 'Work', priority: 'low', completed:false, files:[], createdAt:new Date().toISOString()}); saveData(); refreshAllTables();");
        ev("selectedItems.todo.add(91001); bulkDelete('todo')");
        eq(ev('appData.todos.some(t => t.id === 91001)'), false);
    });
    check('XSS in table data is escaped', () => {
        ev("appData.income.push({id: 91002, date:'2026-12-11', source:'<img src=x onerror=alert(1)>', category:'Other', amount:1, notes:'', files:[]}); saveData(); renderIncome();");
        const html = el('incomeTableBody').innerHTML;
        ok(!html.includes('<img src=x'), 'unescaped img tag');
        ok(html.includes('&lt;img'), 'escaped markup missing');
        ev('appData.income = appData.income.filter(i => i.id !== 91002); saveData(); renderIncome();');
    });
    check('CSV escaping quotes, commas, newlines and formula injection', () => {
        eq(ev('csvCell("a,b")'), '"a,b"');
        eq(ev('csvCell("say \\"hi\\"")'), '"say ""hi"""');
        eq(ev('csvCell("line1\\nline2")'), '"line1\nline2"');
        eq(ev('csvCell("=SUM(A1:A9)")'), "'=SUM(A1:A9)");
        eq(ev('csvCell(-5)'), '-5');
        const rows = ev('exportRows("income")');
        ok(rows[0].includes('Date (BS)'), 'BS column missing from export');
    });
    check('CSV parser handles quoted commas and embedded newlines', () => {
        const parsed = ev('parseCSVText("Date,Source,Notes\\n2026-12-11,\\"Acme, Ltd\\",\\"line one\\nline two\\"")');
        eq(parsed.length, 2);
        eq(parsed[1][1], 'Acme, Ltd');
        eq(parsed[1][2], 'line one\nline two');
    });
    check('CSV import with headers, quoted fields and BS dates', () => {
        const input = el('bulkIncomeCSV');
        const csv = 'Date (AD),Source,Category,Amount,Notes\n"2083-08-25","Office, Kathmandu","Salary",1234.50,"hello, world"\n';
        const file = new w.File([csv], 'income.csv', { type: 'text/csv' });
        Object.defineProperty(input, 'files', { value: [file], configurable: true });
        ev("bulkImportCSV('income')");
        return new Promise(r => setTimeout(r, 80));
    });
    await new Promise(r => setTimeout(r, 100));
    check('CSV import created the expected AD date and source', () => {
        const imported = ev('appData.income.find(i => i.amount === 1234.5)');
        ok(imported, 'BS-dated CSV row not imported');
        eq(imported.date, '2026-12-11');
        eq(imported.source, 'Office, Kathmandu');
    });
    check('shopping purchase never duplicates its linked expense', () => {
        ev("appData.shopping.push({id:91003,name:'Milk',quantity:2,category:'Groceries',estimatedPrice:50,actualPrice:0,notes:'',reminder:'',purchased:false,createdAt:new Date().toISOString()}); saveData();");
        ev("openShoppingModal(91003)");
        el('shoppingPurchased').checked = true;
        el('shoppingActualPrice').value = '60';
        el('addToSpending').checked = true;
        d.getElementById('shoppingForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
        eq(ev('appData.spending.filter(e => e.notes === "Auto-added from shopping list").length'), 1);
        ev("openShoppingModal(91003)");
        el('shoppingPurchased').checked = true;
        el('shoppingActualPrice').value = '60';
        el('addToSpending').checked = true;
        d.getElementById('shoppingForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
        eq(ev('appData.spending.filter(e => e.notes === "Auto-added from shopping list").length'), 1);
    });
    check('restore validates the backup shape', () => {
        const before = ev('appData.income.length');
        try { ev('mergeData({income:"not-an-array", recurring:[]})'); } catch (e) { throw new Error('mergeData threw: ' + e.message); }
        eq(ev('appData.income.length'), before);
    });

    console.log('\n5. Smart Entry (offline AI)');
    const cases = [
        ['spent Rs 450 on lunch yesterday', { type: 'spending', amount: 450, category: 'Food' }],
        ['salary 50000 today', { type: 'income', amount: 50000, category: 'Salary' }],
        ['खर्च ४५० खाना हिजो', { type: 'spending', amount: 450, category: 'Food' }],
        ['2083-08-25 खर्च 1200 किराना', { type: 'spending', amount: 1200, date: '2026-12-11' }],
        ['remind me to submit report tomorrow 5pm urgent', { type: 'todo', priority: 'high', time: '17:00' }],
        ['buy 2 kg rice tomorrow', { quantity: 2 }],
        ['monthly rent 18000 on the 1st', { recurrence: 'monthly', amount: 18000 }],
        ['paid 1200 electricity bill by card', { type: 'spending', amount: 1200, category: 'Bills' }]
    ];
    cases.forEach(([text, expected]) => {
        check('parse: ' + text, () => {
            const p = ev(`parseSmartEntry(${JSON.stringify(text)})`);
            Object.keys(expected).forEach(k => eq(p[k], expected[k], k));
        });
    });
    check('parser reports confidence and explanations', () => {
        const p = ev('parseSmartEntry("spent Rs 450 on lunch yesterday")');
        ok(p.confidence > 0.6, 'confidence too low: ' + p.confidence);
        ok(Array.isArray(p.notes) && p.notes.length >= 3);
        ok(p.title.length > 2, 'title: ' + p.title);
    });
    check('Ctrl+K opens Smart Entry and preview is live', () => {
        d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
        ok(el('smartEntryModal').classList.contains('active'));
        el('smartEntryInput').value = 'spent 300 on coffee today';
        ev('updateSmartPreview()');
        contains(el('smartPreview').innerHTML.toLowerCase(), 'coffee');
        eq(el('smartAmount').value, '300');
    });
    check('saving a smart entry creates the right record', () => {
        const before = ev('appData.spending.length');
        ev('saveSmartEntry()');
        eq(ev('appData.spending.length'), before + 1);
        const last = ev('appData.spending[appData.spending.length - 1]');
        eq(last.amount, 300);
        eq(last.category, 'Food');
        ok(!el('smartEntryModal').classList.contains('active'));
    });
    check('category corrections are learned locally', () => {
        const before = ev('Object.keys(appData.settings.smartRules).length');
        ev('learnSmartRule("espresso starbucks", "Food", "spending")');
        ok(ev('Object.keys(appData.settings.smartRules).length') > before);
        const p = ev('parseSmartEntry("espresso 120 today")');
        eq(p.category, 'Food');
    });

    console.log('\n6. Recurring entries, insights, badges');
    check('recurring rules generate due occurrences once', () => {
        ev(`createRecurringRule({
            type:'spending', frequency:'monthly', nextDate:'2026-10-01',
            template:{description:'Rent', amount:900, category:'Bills', paymentMethod:'Cash'}
        }); processRecurring();`);
        const first = ev('appData.spending.filter(e => e.recurringId).length');
        ok(first >= 3, 'expected >=3 generated occurrences, got ' + first);
        ev('processRecurring()');
        eq(ev('appData.spending.filter(e => e.recurringId).length'), first);
    });
    check('BS-monthly recurrence respects BS month lengths', () => {
        eq(ev("nextRecurrenceDate('2026-12-11','bs-monthly')"), ev('bsToAD(2083,9,25)'));
    });
    check('insights, badges and period labels render', () => {
        ev('updateSmartInsights(); updateBadges();');
        ok(el('smartInsights').querySelectorAll('.insight-card').length >= 4);
        ok(el('currentPeriodLabel').textContent.length > 0);
    });
    check('BS mode uses BS month boundaries for stats', () => {
        ev("setCalendarMode('bs')");
        const p = ev('getCurrentPeriod()');
        eq(p.start, '2026-11-17');
        eq(p.end, '2026-12-15');
        eq(p.label, 'Mangsir 2083 BS');
        ev("setCalendarMode('ad')");
    });
    check('dashboard renders with BS dates and both-date mode', () => {
        ev('appData.settings.calendarMode="bs"; appData.settings.showBothDates=true; refreshAllTables();');
        contains(el('incomeTableBody').textContent, '2083');
        contains(el('incomeTableBody').textContent, '2026');
        ev('appData.settings.calendarMode="ad"; appData.settings.showBothDates=false; refreshAllTables();');
    });

    console.log('\n7. Security & round-trips');
    check('BS dates in a BS CSV column convert correctly', () => {
        eq(ev("normaliseImportDate('2083-08-25 BS')"), '2026-12-11');
        eq(ev("normaliseImportDate('2083-08-25')"), '2026-12-11');
        eq(ev("normaliseImportDate('2083-08-25 AD')"), '2083-08-25');
        eq(ev("normaliseImportDate('2026-12-11')"), '2026-12-11');
        eq(ev("normaliseImportDate('11/12/2026')"), '2026-12-11');
    });
    check('exported CSV header is importable and includes both calendars', () => {
        const header = ev('exportRows("income")[0]');
        const keys = header.map(csvHeaderKey => w.eval('csvHeaderKey')(csvHeaderKey));
        ok(header.includes('Date (AD)') && header.includes('Date (BS)'));
        const csv = ev('exportRows("income").map(r => r.map(csvCell).join(",")).join("\\r\\n")');
        const parsed = ev('parseCSVText(' + JSON.stringify(csv) + ')');
        eq(parsed.length, ev('appData.income.length') + 1);
    });
    check('custom category names cannot inject HTML into selects', () => {
        ev("appData.settings.incomeCategories.push('<img src=x onerror=alert(1)>'); updateCategorySelects();");
        eq(el('incomeCategory').querySelectorAll('img').length, 0, 'injected element in select');
        ok([...el('incomeCategory').options].some(o => o.value === '<img src=x onerror=alert(1)>'), 'option value was mangled');
        ev("appData.settings.incomeCategories.pop(); updateCategorySelects();");
    });
    check('display settings apply immediately', () => {
        el('bsDisplayStyle').value = 'nepali';
        el('showBothDates').checked = true;
        ev('applyDisplaySettings()');
        ok(ev("appData.settings.bsDisplayStyle === 'nepali'"));
        contains(ev('formatDate("2026-12-11")'), 'मंसिर');
        contains(el('headerDate').textContent, 'मंसिर');
        el('bsDisplayStyle').value = 'english';
        el('showBothDates').checked = false;
        ev('applyDisplaySettings()');
    });
    check('Excel / PDF exports warn instead of throwing when CDNs are missing', () => {
        ev('exportToExcel(appData.income, "income"); exportToPDF(appData.income, "income");');
        ev('exportToCSV(appData.income, "income")');
        ok(w.__lastBlob, 'CSV download was not triggered');
    });
    await checkAsync('PIN is stored hashed, not in plaintext, and still unlocks', async () => {
        el('newPin').value = '1234';
        await w.eval('setNewPin()');
        const stored = w.eval('appData.settings.pinCode');
        ok(String(stored).startsWith('sha256$') || String(stored).startsWith('fnv$'), 'PIN not hashed: ' + stored);
        ok(!String(stored).includes('1234'), 'plaintext PIN still present');
        w.eval('showLockScreen()');
        el('pinEntry').value = '9999';
        await w.eval('unlockApp()');
        ok(w.eval('isAppLocked === true'), 'wrong PIN unlocked the app');
        el('pinEntry').value = '1234';
        await w.eval('unlockApp()');
        ok(w.eval('isAppLocked === false'), 'correct PIN did not unlock');
        w.eval("appData.settings.pinEnabled = false; appData.settings.pinCode = ''; saveData();");
    });

    console.log('\n8. Three-row responsive navigation & visual refresh');
    const css = d.querySelector('style').textContent;
    check('six tabs live in one 3-row x 2-column nav grid', () => {
        const grid = d.querySelector('.nav-grid');
        ok(grid, 'missing .nav-grid');
        const tabs = [...grid.querySelectorAll('.nav-tab')];
        eq(tabs.map(t => t.dataset.tab), ['dashboard', 'income', 'spending', 'todo', 'shopping', 'settings']);
        ok(tabs.every(t => t.type === 'button'), 'nav buttons should have type=button');
        contains(css, 'grid-template-columns: repeat(2, minmax(0, 1fr))');
        contains(css, 'grid-template-rows: repeat(3, minmax(0, auto))');
    });
    check('nav never scrolls horizontally and tab labels can wrap', () => {
        const navRules = [...css.matchAll(/\.nav-tabs\s*\{([^}]*)\}/g)];
        const scrolling = navRules.filter(m => m[1].includes('overflow-x: auto')).pop();
        const visible = navRules.filter(m => m[1].includes('overflow: visible')).pop();
        ok(scrolling && visible, 'missing a nav overflow rule');
        ok(visible.index > scrolling.index, 'the horizontal-scroll nav rule must be overridden');
        ok(!navRules.slice(navRules.indexOf(visible) + 1).some(m => m[1].includes('overflow-x: auto')),
            'a later nav rule re-enables horizontal scrolling');

        const tabRules = [...css.matchAll(/(?:^|\n)\s*\.nav-tab\s*\{([^}]*)\}/g)];
        const nowrap = tabRules.filter(m => m[1].includes('white-space: nowrap')).pop();
        const wrap = tabRules.filter(m => m[1].includes('white-space: normal')).pop();
        ok(nowrap && wrap, 'missing a nav-tab white-space rule');
        ok(wrap.index > nowrap.index, 'nowrap tab labels must be overridden');
        contains(css, 'body { overflow-x: clip; }');

        const navStyle = w.getComputedStyle(d.querySelector('.nav-tabs'));
        const gridStyle = w.getComputedStyle(d.querySelector('.nav-grid'));
        eq(navStyle.overflowX, 'visible');
        eq(gridStyle.display, 'grid');
        eq(gridStyle.gridTemplateColumns, 'repeat(2, minmax(0, 1fr))');
        eq(gridStyle.gridTemplateRows, 'repeat(3, minmax(0, auto))');
        eq(w.getComputedStyle(d.querySelector('.nav-tab')).whiteSpace, 'normal');
    });
    check('active tab is announced with aria-current', () => {
        eq(d.querySelector('.nav-tab.active').getAttribute('aria-current'), 'page');
        ev("switchTab('income')");
        eq(d.querySelector('.nav-tab[data-tab="income"]').getAttribute('aria-current'), 'page');
        ok(!d.querySelector('.nav-tab[data-tab="dashboard"]').hasAttribute('aria-current'));
        ev("switchTab('dashboard')");
    });
    check('header subtitle shows a live AD/BS date', () => {
        contains(el('headerDate').textContent, 'Offline · AD · ');
        contains(el('headerDate').textContent, String(new Date().getFullYear()));
        ev('toggleCalendarMode()');
        contains(el('headerDate').textContent, 'Offline · BS · ');
        contains(el('headerDate').textContent, '2083');
        ev('toggleCalendarMode()');
        contains(el('headerDate').textContent, 'Offline · AD · ');
    });
    check('header controls have accessible names and mobile-collapsible labels', () => {
        ok(d.querySelectorAll('.header-actions [aria-label]').length >= 8);
        contains(css, '.header-actions .btn-label { display: none; }');
    });

    console.log('\n9. Final health');
    check('no uncaught errors after the full suite', () => eq(errors, []));
    check('localStorage contains a valid, restorable snapshot', () => {
        const parsed = JSON.parse(w.localStorage.getItem('personalOrganizerProData'));
        ok(parsed && Array.isArray(parsed.income) && Array.isArray(parsed.recurring));
        ok(parsed.settings && typeof parsed.settings.smartRules === 'object');
    });
    check('all inline script functions referenced by onclick exist', () => {
        const handlers = [...d.querySelectorAll('[onclick]')]
            .map(node => node.getAttribute('onclick'))
            .flatMap(code => {
                const names = [];
                const re = /(?:^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g;
                let m;
                while ((m = re.exec(code)) !== null) names.push(m[1]);
                return names;
            });
        const builtins = new Set(['document', 'setTimeout', 'confirm', 'alert', 'parseInt', 'event', 'this']);
        const missing = [...new Set(handlers)].filter(name => !builtins.has(name) && ev(`typeof ${name}`) !== 'function');
        eq(missing, []);
    });

    console.log(`\n${failed === 0 ? '\x1b[32m' : '\x1b[31m'}${passed} passed, ${failed} failed\x1b[0m\n`);
    w.close();
    process.exit(failed ? 1 : 0);
}

main().catch(e => { console.error(e); w.close(); process.exit(1); });
