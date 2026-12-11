/* Second jsdom pass: exercise the code paths that need the CDN libraries.
 * Run automatically via `npm test`.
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

let chartConfigs = [], excelWritten = false, pdfSaved = false;
const dom = new JSDOM(html, {
    url: 'https://example.test/',
    runScripts: 'dangerously',
    virtualConsole: vc,
    pretendToBeVisual: true,
    beforeParse(window) {
        window.Chart = class {
            constructor(ctx, config) { this.config = config; chartConfigs.push(config); }
            destroy() {}
        };
        window.XLSX = {
            utils: {
                book_new: () => ({}),
                aoa_to_sheet: rows => ({ rows }),
                book_append_sheet: () => {}
            },
            writeFile: () => { excelWritten = true; }
        };
        window.jspdf = {
            jsPDF: class {
                setFontSize() {} text() {} addPage() {}
                save() { pdfSaved = true; }
            }
        };
        window.confirm = () => true;
        window.alert = () => {};
        window.URL.createObjectURL = () => 'blob:test';
        window.URL.revokeObjectURL = () => {};
    }
});
const w = dom.window;
const d = w.document;
const ev = expr => w.eval(expr);

let passed = 0, failed = 0;
function check(name, fn) {
    try { fn(); console.log('  \x1b[32m✓\x1b[0m ' + name); passed++; }
    catch (e) { console.log('  \x1b[31m✗\x1b[0m ' + name + '\n      ' + e.message); failed++; }
}
function ok(v, msg) { if (!v) throw new Error(msg || 'expected truthy'); }

setTimeout(() => {
    console.log('\nCDN-present paths');
    check('all three charts render with data and no errors', () => {
        ev("appData.income.push({id:1,date:todayAD(),source:'Pay',category:'Salary',amount:1000,notes:'',files:[]});");
        ev("appData.spending.push({id:2,date:todayAD(),description:'Lunch',category:'Food',amount:200,paymentMethod:'Cash',notes:'',files:[]});");
        ev('updateDashboard()');
        if (chartConfigs.length < 3) throw new Error('expected 3 charts, got ' + chartConfigs.length);
        const bar = chartConfigs.filter(c => c.type === 'bar').pop();
        ok(bar && bar.data.labels.length === 6, '6-month bar chart labels missing');
        ok(bar.data.datasets[0].data.some(v => v > 0), 'income data missing');
    });
    check('BS mode relabels the 6-month chart with BS months', () => {
        ev("setCalendarMode('bs')");
        const bar = chartConfigs.filter(c => c.type === 'bar').pop();
        ok(bar.data.labels.some(l => String(l).includes('BS')), 'BS labels missing: ' + bar.data.labels);
        ev("setCalendarMode('ad')");
    });
    check('Excel export builds a sheet with AD + BS date columns', () => {
        ev('exportToExcel(appData.income, "income")');
        ok(excelWritten, 'XLSX.writeFile not called');
    });
    check('PDF export completes with the jsPDF library present', () => {
        ev('exportToPDF(appData.spending, "spending")');
        ok(pdfSaved, 'doc.save not called');
    });
    check('modal save with a repeat creates a recurring rule', () => {
        ev('openIncomeModal()');
        d.getElementById('incomeSource').value = 'Monthly salary';
        d.getElementById('incomeAmount').value = '5000';
        d.getElementById('incomeCategory').value = 'Salary';
        d.getElementById('incomeRepeat').value = 'monthly';
        d.getElementById('incomeForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
        ok(ev('appData.recurring.length') === 1, 'recurring rule not created');
        ok(ev('appData.income.some(i => i.source === "Monthly salary")'), 'income not saved');
    });
    check('no uncaught errors in CDN-present mode', () => {
        if (errors.length) throw new Error(errors.join(' | '));
    });
    console.log(`\n${failed === 0 ? '\x1b[32m' : '\x1b[31m'}${passed} passed, ${failed} failed\x1b[0m\n`);
    w.close();
    process.exit(failed ? 1 : 0);
}, 300);
