const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const sass = require('sass');
const { JSDOM } = require('jsdom');
const css = sass.compile(path.join(__dirname, '../src/blocks/custom-login/style.scss')).css;

function setup(editorClass = '') {
 // Design Group generates display:none when isAppear is false. This stylesheet
 // exercises that declaration against the auth-specific CSS cascade.
 const native = '.native-group { display:none; } .native-group.appear { display:block; }';
 const window = new JSDOM(`<style>${native}${css}</style><div class="${editorClass}"><div class="itmar-wrap native-group"><div class="wp-block-itmar-design-group itmar-auth-modal"></div></div></div>`).window;
 const shell = window.document.querySelector('.native-group');
 return { window, shell, modal: shell.firstElementChild, display: () => window.getComputedStyle(shell).display };
}

test('editor To Front and To Back retain control of auth modal visibility', () => {
 const { shell, modal, display } = setup('editor-styles-wrapper');
 assert.equal(display(), 'none');
 shell.classList.add('appear');
 assert.equal(display(), 'block');
 modal.classList.add('is-selected');
 shell.classList.remove('appear');
 assert.equal(display(), 'none', 'selection must not override To Back');
});

test('frontend remains closed even if an editor preview was saved visible', () => {
 const { shell, modal, display } = setup('site');
 shell.classList.add('appear');
 assert.equal(display(), 'none');
 modal.classList.add('is-open');
 assert.equal(display(), 'block');
 modal.hidden = true;
 assert.equal(display(), 'none');
});
