const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { JSDOM } = require('jsdom');
const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/blocks/authModal.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function setup(markup = '<button id="opener">Login</button><a href="#register" id="register-link">Register</a><section class="itmar-auth-modal" id="login"><h2>Login</h2><div class="wp-block-itmar-coustom-login"><div class="itmar-wrap"><div class="figure_fieldset"><input id="user"></div><div class="figure_fieldset" style="display:none"><p>Error</p></div></div></div><a class="itmar-auth-retry" href="#retry">Retry</a><button class="itmar-auth-close">Close</button></section><section class="itmar-auth-modal" id="register"><h2>Register</h2><input id="email"><button class="itmar-auth-close">Close</button></section>') {
 const dom = new JSDOM(markup, { url: 'https://demo.test/booking/' });
 const w = dom.window;
 w.HTMLElement.prototype.getClientRects = function () { return this.closest('[style*="display: none"]') ? [] : [{}]; };
 const jq = () => ({ stop() {} }); // Animation completion is exercised in the browser.
 const mod = { exports: {} };
 new Function('exports', 'document', 'window', 'HTMLElement', 'Element', 'requestAnimationFrame', 'itmar_option', 'jQuery', source)(mod.exports, w.document, w, w.HTMLElement, w.Element, cb => cb(), { isLoggedIn: false }, jq);
 mod.exports.initAuthModals();
 return { w, d: w.document, api: mod.exports };
}
test('auth dialogs open independently, switch without losing return focus, and close on Escape', () => {
 const { w, d } = setup();
 assert.equal(d.getElementById('login').hidden, true);
 assert.equal(d.getElementById('register').hidden, true);
 const opener = d.getElementById('opener'); opener.focus();
 const event = new w.CustomEvent('itmar:open-auth-modal', { bubbles: true, cancelable: true });
 assert.equal(d.getElementById('login').dispatchEvent(event), false);
 assert.equal(d.getElementById('login').hidden, false);
 assert.equal(d.activeElement.id, 'login-user');
 assert.equal(d.body.style.overflow, 'hidden');
 d.getElementById('register-link').click();
 assert(!d.getElementById('login').classList.contains('is-open'));
 assert.equal(d.getElementById('login').hidden, true);
 assert.equal(d.getElementById('register').hidden, false);
 assert(d.getElementById('register').classList.contains('is-open'));
 d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
 assert.equal(d.activeElement, opener);
 assert.equal(d.getElementById('register').hidden, true);
 assert.equal(d.body.style.overflow, '');
});
test('ITMAR group IDs open the enclosing dialog and retain its positioned wrapper', () => {
 const { w, d } = setup('<main><a href="#group-login" id="open">Login</a><div class="itmar-wrap" id="shell"><div class="wp-block-itmar-design-group itmar-auth-modal"><div class="group_contents" id="group-login"><h2>Login</h2><input id="user"><button class="itmar-auth-close">Close</button></div></div></div></main>');
 const shell = d.getElementById('shell'), modal = shell.firstElementChild;
 assert.equal(shell.parentElement, d.body);
 assert.equal(modal.hidden, true);
 const event = new w.CustomEvent('itmar:open-auth-modal', { bubbles: true, cancelable: true });
 assert.equal(d.getElementById('group-login').dispatchEvent(event), false);
 assert.equal(modal.hidden, false);
 assert.equal(d.activeElement.id, 'group-login-user');
 d.getElementById('group-login').click();
 assert.equal(modal.hidden, true);
 d.getElementById('open').click();
 assert.equal(modal.hidden, false);
 modal.querySelector('.itmar-auth-close').click();
 assert.equal(modal.hidden, true);
});
test('focus stays inside the dialog and retry restores the input after an animated error', () => {
 const { w, d, api } = setup();
 const modal = d.getElementById('login'); api.openAuthModal(modal);
 modal.querySelector('.itmar-auth-close').focus();
 d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
 assert.equal(d.activeElement.id, 'login-user');
 const fields = modal.querySelectorAll('.figure_fieldset');
 fields[0].style.cssText = 'opacity:0;transform:scale(.8);display:none';
 fields[1].style.display = 'block';
 modal.querySelector('.itmar-auth-retry').click();
 assert.equal(fields[0].style.opacity, '');
 assert.equal(fields[0].style.display, 'block');
 assert.equal(fields[1].style.display, 'none');
 assert.equal(d.activeElement.id, 'login-user');
});
