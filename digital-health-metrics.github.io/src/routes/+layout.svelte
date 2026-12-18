<script>
	import SearchGate from '#lib/SearchGate.svelte';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Footer, Header, SkipLink } from '@lilydesignsystem/svelte-headless';
	import PickerBar, { DEFAULT_THEMES } from '@lilydesignsystem/svelte-picker-bar';
	// The picker menus' option lists are left empty while prerendering: written
	// into every page they bloat the build past GitHub Pages' 1 GB limit.
	import { browser } from '$app/env';
	import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, localeLabel } from '#lib/locales.js';
	import { ui } from '#lib/i18n.js';

	let { data, children } = $props();

	// page.data is the merged data across the whole layout hierarchy, so on a
	// locale-scoped route this picks up that locale's own bookTitle (set by
	// [locale]/+layout.server.js, overriding this root layout's own
	// canonical-locale one) instead of always showing the English title in
	// the header/footer. The 404.html fallback is rendered without layout
	// data at all, so this falls back to something sensible rather than
	// throwing on a page that exists to be shown when something has already
	// gone wrong.
	const bookTitle = $derived(page.data?.bookTitle ?? data?.bookTitle ?? 'Digital Health Metrics');
	const locales = $derived(data?.locales ?? []);
	// Only a locale the site actually publishes counts: an unknown code in the
	// URL (a stale or mistyped link such as /de-001/ — German here is de-de)
	// is not a locale. Treating it as one made the picker write that code into
	// <html lang> and into the visitor's saved locale, poisoning later visits.
	const locale = $derived.by(() => {
		const code = page.params.locale;
		return code && locales.includes(code) ? code : undefined;
	});
	const t = $derived(ui(locale ?? DEFAULT_LOCALE));

	// Contents/Topics/Search only make sense once a locale is chosen; outside
	// a locale (the root picker, /about/) the nav only offers Home and About.
	const topLinks = $derived(
		locale
			? [
					{ href: `/${locale}/`, label: t.navHome },
					{ href: `/${locale}/contents/`, label: t.navContents },
					{ href: `/${locale}/topics/`, label: t.navTopicsAZ },
					{ href: `/${locale}/search/`, label: t.navSearch },
					{ href: '/about/', label: t.navAbout }
				]
			: [
					{ href: '/', label: t.navHome },
					{ href: '/about/', label: t.navAbout }
				]
	);

	// The link picker's list: this project's own pages and the places it lives
	// and is published. Internal pages navigate client-side; the static files
	// and external sites open in a new tab (they are not routes). Labels are
	// translated where they are words (t.*) and left as-is where they are file
	// names or proper nouns.
	const projectLinks = $derived([
		{ label: t.navHome, href: resolve(locale ? `${locale}/` : ''), current: page.url.pathname === (locale ? `/${locale}/` : '/') },
		{ label: t.navAbout, href: resolve('about/'), current: page.url.pathname === '/about/' },
		{ label: t.footerSourceLink, href: 'https://github.com/digital-health-metrics/digital-health-metrics', newTab: true },
		{ label: 'llms.txt', href: '/llms.txt', newTab: true },
		{ label: 'llms.json', href: '/llms.json', newTab: true },
		{ label: 'sitemap.xml', href: '/sitemap.xml', newTab: true },
		{ label: 'Lily Design System', href: 'https://lilydesignsystem.com/', newTab: true }
	]);

	/** @param {string} url @param {string} title */
	const mailtoHref = (url, title) =>
		`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`;
	/** @param {string} url */
	const linkedinHref = (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
	/** @param {string} url @param {string} title */
	const redditHref = (url, title) =>
		`https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`;
	/** @param {string} url @param {string} title */
	const blueskyHref = (url, title) =>
		`https://bsky.app/intent/compose?text=${encodeURIComponent(`${title} ${url}`)}`;
	/** @param {string} url @param {string} title */
	const mastodonHref = (url, title) =>
		`https://mastodonshare.com/?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;

	const shareTargets = $derived([
		{ id: 'email', label: t.shareEmailLabel, href: mailtoHref },
		{ id: 'linkedin', label: t.shareLinkedinLabel, href: linkedinHref },
		{ id: 'reddit', label: t.shareRedditLabel, href: redditHref },
		{ id: 'bluesky', label: t.shareBlueskyLabel, href: blueskyHref },
		{ id: 'mastodon', label: t.shareMastodonLabel, href: mastodonHref }
	]);

	// PickerBar's catalogue is one A–Z list by label; this site's spec puts the
	// UK and US themes last, so reorder here and turn the picker's own sort off.
	/** @param {string} slug */
	const isUkOrUsTheme = (slug) => /^united-(kingdom|states)-/.test(slug);
	const themes = [
		...DEFAULT_THEMES.filter((slug) => !isUkOrUsTheme(slug)),
		...DEFAULT_THEMES.filter(isUkOrUsTheme)
	];

	const path = $derived(page.url.pathname);

	/** @param {string} href */
	function current(href) {
		return path === resolve(`${href}`.slice(1)) || path === href;
	}

	// The locale picker only changes `lang`/`dir` and calls this — it never
	// navigates on its own. On a topic page, `localeLinks` (from book.js, via
	// each topic's .locale-peer-id) gives the exact URL for the same topic in
	// the target locale, since slugs can differ by locale. Off a topic page,
	// swapping the leading `/<code>/` segment is exact (home/contents/topics/
	// search have no per-locale slug). With no locale in the URL at all
	// (the root picker, /about/), there's nothing to preserve — go to that
	// locale's home.
	/** @param {string} next */
	function navigateToLocale(next) {
		// Already showing this locale: nothing to navigate to.
		if (next === locale) return;
		const links = page.data?.localeLinks;
		if (links?.[next]) {
			goto(resolve(`${links[next]}`.slice(1)), { refreshAll: true });
			return;
		}
		if (locale) {
			goto(resolve(`${path.replace(/^\/[\w-]+/, `/${next}`)}`.slice(1)), { refreshAll: true });
			return;
		}
		// The 404 page has no locale to go to; the picker's restore of the
		// stored locale must not navigate a visitor away from it.
		if (page.status === 404) return;
		// The root page owns the decision about where "/" goes (the browser's
		// language, then the saved locale, then the default — see
		// preferredLocale in $lib/locales.js) and keeps a search query
		// (/?<target>) in place. The picker's own restore of the saved locale
		// must not race it by navigating first.
		if (page.url.pathname === '/') return;
		goto(resolve(`${next}/`), { refreshAll: true });
	}
</script>

<svelte:head>
	<meta name="theme-color" content="#ffffff" />
</svelte:head>

<SkipLink class="skip-link" href="#main" label={t.skipToContent} />

<Header class="site-header" label="Site">
	<div class="site-header-inner">
		<a class="site-brand" href={resolve('')}>
			<span class="site-brand-mark" aria-hidden="true">⚕</span>
			<span class="site-brand-name">{bookTitle}</span>
		</a>

		<nav class="site-nav" aria-label="Main">
			{#each topLinks as link (link.href)}
				<a
					href={resolve(link.href.slice(1))}
					aria-current={current(link.href) ? 'page' : undefined}
				>{link.label}</a>
			{/each}
			<a href="https://github.com/digital-health-metrics/digital-health-metrics">GitHub</a>
		</nav>

		{#snippet shareIcon()}
			<!-- Outline arrow: an explicit-size SVG (not an em-scaled text glyph),
			     so it sidesteps the --lily-picker-icon-scale font-size math entirely. -->
			<svg
				class="share-picker-icon"
				viewBox="0 0 16 16"
				width="1.05rem"
				height="1.05rem"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"
			><path d="M2.5 8h11M9 3.5 13.5 8 9 12.5"></path></svg>
		{/snippet}

		<PickerBar
			class="site-controls"
			links={projectLinks}
			linkProps={{ navigate: (/** @type {string} */ href) => goto(href) }}
			labels={{
				link: t.pickerLinks,
				search: t.navSearch,
				searchInput: t.searchInputLabel,
				searchSubmit: t.navSearch,
				theme: t.pickerTheme,
				locale: t.pickerLanguage,
				textSize: t.pickerTextSize,
				share: t.pickerShare
			}}
			themesUrl={resolve('assets/themes/')}
			themes={browser ? themes : []}
			themeProps={{
				defaultValue: 'light',
				detectFromSystem: true,
				sortThemes: false,
				storageKey: 'digital-health-metrics.theme'
			}}
			locales={browser ? locales : []}
			localeProps={{
				value: locale ?? '',
				defaultValue: DEFAULT_LOCALE,
				storageKey: LOCALE_STORAGE_KEY,
				localeLabels: Object.fromEntries(locales.map((code) => [code, localeLabel(code)])),
				onChange: navigateToLocale
			}}
			textSizeProps={{
				defaultValue: 'normal',
				storageKey: 'digital-health-metrics.text-size'
			}}
			shareTargets={shareTargets}
			shareProps={{
				title: bookTitle,
				copyLabel: t.shareCopyLink,
				copiedLabel: t.shareCopied,
				copyFailedLabel: t.shareCopyFailed,
				children: shareIcon
			}}
		/>
	</div>
</Header>

<div class="site-body">
	<main id="main" class="site-main">
		<SearchGate {children} />
	</main>
</div>

<Footer class="site-footer" label="Site">
	<div class="site-footer-inner">
		<p>
			<strong>{bookTitle}</strong>{t.footerTaglineSuffix}
		</p>
		<p class="site-footer-byline">
			Led by <a href="https://linkedin.com/in/joelparkerhenderson">Joel Parker Henderson</a>.
		</p>
		<p class="site-footer-note">
			{t.footerNote}
		</p>
		<nav class="site-footer-links" aria-label="Footer">
			{#if locale}
				<a href={resolve(`${locale}/contents/`)}>{t.navContents}</a>
				<a href={resolve(`${locale}/topics/`)}>{t.navTopicsAZ}</a>
				<a href={resolve(`${locale}/search/`)}>{t.navSearch}</a>
			{/if}

			<a href={resolve('about/')}>{t.navAbout}</a>

			<a
				href="https://github.com/digital-health-metrics/digital-health-metrics"
			>{t.footerSourceLink}</a>
		</nav>
	</div>
</Footer>
