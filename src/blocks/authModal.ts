/** Auth forms remain ordinary blocks; these helpers only manage their dialog shell. */
const MODAL = '.itmar-auth-modal';
const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex="0"]';
let active: HTMLElement | null = null;
let returnFocus: HTMLElement | null = null;
let previousOverflow = '';

const dialogFromTarget = (target: Element | null): HTMLElement | null =>
	target?.closest<HTMLElement>(MODAL) ?? null;
const dialogShell = (modal: HTMLElement): HTMLElement =>
	modal.parentElement?.classList.contains('itmar-wrap') ? modal.parentElement : modal;

export function closeAuthModal(): void {
	if (!active) return;
	active.classList.remove('is-open');
	active.hidden = true;
	active.setAttribute('aria-hidden', 'true');
	active = null;
	document.body.style.overflow = previousOverflow;
	returnFocus?.focus();
}

export function openAuthModal(modal: HTMLElement): void {
	if (!modal.matches(MODAL)) return;
	if (!active) {
		returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		previousOverflow = document.body.style.overflow;
	} else {
		active.classList.remove('is-open');
		active.hidden = true;
		active.setAttribute('aria-hidden', 'true');
	}
	active = modal;
	modal.hidden = false;
	modal.classList.add('is-open');
	modal.setAttribute('aria-hidden', 'false');
	document.body.style.overflow = 'hidden';
	requestAnimationFrame(() => {
		const first = Array.from(modal.querySelectorAll<HTMLElement>(FOCUSABLE))
			.find(el => el.getClientRects().length && !el.hasAttribute('disabled'));
		(first ?? modal).focus();
	});
}

export function initAuthModals(): void {
	const modals = document.querySelectorAll<HTMLElement>(MODAL);
	if (!modals.length) return;
	modals.forEach(modal => {
		modal.hidden = true;
		modal.setAttribute('role', 'dialog');
		modal.setAttribute('aria-modal', 'true');
		modal.setAttribute('aria-hidden', 'true');
		modal.tabIndex = -1;
		const modalId = modal.id || modal.querySelector<HTMLElement>(':scope > .group_contents[id]')?.id || 'itmar-auth';
		// Login and registration both use a field named "password". Keep names
		// for the shared backend, while making each label's DOM target unique.
		modal.querySelectorAll<HTMLInputElement>('input[id]').forEach(input => {
			const oldId = input.id;
			input.id = `${modalId}-${oldId}`;
			modal.querySelectorAll<HTMLLabelElement>('label[for]').forEach(label => {
				if (label.htmlFor === oldId) label.htmlFor = input.id;
			});
		});
		const heading = modal.querySelector<HTMLElement>('h2, h3');
		if (heading) {
			heading.id ||= `${modalId}-title`;
			modal.setAttribute('aria-labelledby', heading.id);
		}
		// Fixed dialogs must not inherit a layout group's transform or clipping.
		document.body.appendChild(dialogShell(modal));
	});
	document.addEventListener('itmar:close-auth-modal', closeAuthModal);
	document.addEventListener('itmar:open-auth-modal', event => {
		const target = event.target instanceof Element ? dialogFromTarget(event.target) : null;
		if (target) {
			event.preventDefault();
			openAuthModal(target);
		}
	});
	document.addEventListener('click', event => {
		const target = event.target instanceof Element ? event.target : null;
		const link = target?.closest<HTMLAnchorElement>('a[href^="#"]');
		const modal = link ? dialogFromTarget(document.getElementById(link.getAttribute('href')!.slice(1))) : null;
		if (modal?.matches(MODAL)) {
			event.preventDefault();
			event.stopImmediatePropagation();
			openAuthModal(modal);
			return;
		}
		if (active && target?.closest('.itmar-auth-retry')?.closest(MODAL) === active) {
			event.preventDefault();
			event.stopImmediatePropagation();
			const form = active.querySelector('.wp-block-itmar-coustom-login, .wp-block-itmar-member-register');
			const formWrap = form?.querySelector<HTMLElement>(':scope > .itmar-wrap');
			if (formWrap) { jQuery(formWrap).stop(true, true); formWrap.style.removeProperty('height'); }
			form?.querySelectorAll<HTMLElement>('.figure_fieldset').forEach((fieldset, index) => {
				jQuery(fieldset).stop(true, true);
				for (const property of ['transform', 'opacity', 'position', 'left', 'top', 'visibility']) fieldset.style.removeProperty(property);
				fieldset.classList.toggle('appear', index === 0);
				fieldset.style.display = index === 0 ? 'block' : 'none';
			});
			form?.querySelector<HTMLElement>('input')?.focus();
			return;
		}
		const backdrop = active && (target === active || target === dialogShell(active) || target === active.querySelector(':scope > .group_contents'));
		if (active && (backdrop || target?.closest('.itmar-auth-close') || target?.closest('[data-back="back"]'))) {
			if (!backdrop && target?.closest(MODAL) !== active) return;
			event.preventDefault();
			event.stopImmediatePropagation();
			closeAuthModal();
		}
	}, true);
	document.addEventListener('keydown', event => {
		if (!active) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			closeAuthModal();
		} else if (event.key === 'Tab') {
			const items = Array.from(active.querySelectorAll<HTMLElement>(FOCUSABLE))
				.filter(el => el.getClientRects().length && !el.hasAttribute('disabled'));
			const first = items[0], last = items[items.length - 1];
			if (!first) { event.preventDefault(); active.focus(); }
			else if (event.shiftKey && (document.activeElement === first || document.activeElement === active)) {
				event.preventDefault(); last.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault(); first.focus();
			}
		}
	});
	if (new URLSearchParams(window.location.search).has('registered')) {
		const registration = document.querySelector<HTMLElement>(`${MODAL}:has(.wp-block-itmar-member-register)`);
		if (registration) openAuthModal(registration);
	}
	if (itmar_option.isLoggedIn) {
		document.querySelectorAll<HTMLElement>('.itmar-auth-register-link').forEach(el => { el.hidden = true; });
	}
}
