#!/usr/bin/env node
// Vendor the book's Markdown into content/ so this site builds standalone.
//
// Source: $BOOK if set, else the monorepo root this site lives in (..).
// Run after the book changes:  pnpm run sync:content
//
// The book publishes topics per locale: locales/<locale>/topics/<slug>/index.md,
// plus a `.locale-peer-id` file per topic directory that is byte-identical across
// every locale's version of "the same" topic (slugs can differ by locale, e.g.
// one locale's hyphenated-english-slug vs another's differently-spelled one).
// That peer-id is how the site resolves "the same page in another locale" for
// the locale switcher, without needing a central manifest.
//
// Only the site's 32 PUBLIC locales are synced (see $lib/locales.js). The
// content monorepo also carries `en-gb-oxendict`, an internal, unpublished
// authoring locale used to draft content before it is translated out to the
// public locales below — it is deliberately never copied into content/, so it
// can never leak onto the public site. This list is enumerated explicitly
// (not auto-discovered from the book's locales/ directory) precisely so that
// adding a new authoring-only locale upstream can never silently publish it
// here.
const PUBLIC_LOCALES = [
	'en-us',
	'en-gb',
	'en-001',
	'cy-001',
	'cy-gb',
	'cy-ar',
	'zh-th',
	'hi-np',
	'de-at',
	'zh-cn',
	'es-001',
	'hi-001',
	'ar-001',
	'fr-001',
	'pt-001',
	'de-de',
	'de-001',
	'ru-001',
	'ar-eg',
	'ar-dz',
	'bn-bd',
	'bn-in',
	'hi-in',
	'ko-kr',
	'es-es',
	'pt-pt',
	'pt-br',
	'fr-ca',
	'es-mx',
	'ja-jp',
	'ru-ru',
	'ru-by',
	'fr-fr',
	'sv-se',
	'nl-nl',
	'ur-pk',
	'id-id',
	'id-my',
	'it-it',
	'uk-ua',
	'fi-fi',
	'no-no',
	'da-dk',
	'pl-pl',
	'vi-001',
	'vi-vn',
	'th-th',
	'et-001',
	'th-001',
	'tr-tr',
	'bn-001',
	'id-001',
	'ja-001',
	'ko-001',
	'zh-001',
	'sv-001',
	'nl-001',
	'ur-001',
	'da-001',
	'fi-001',
	'it-001',
	'tr-001',
	'is-is',
	'is-001',
	'zh-tw',
	'sw-tz',
	'sw-001',
	'kn-001',
	'kw-001',
	'kw-gb',
	'lb-001',
	'lb-lu',
	'lo-001',
	'lo-la',
	'lt-001',
	'lt-lt',
	'lv-001',
	'lv-lv',
	'mr-001',
	'ms-001',
	'mt-001',
	'mt-mt',
	'pcm-001',
	'ro-001',
	'ro-ro',
	'sco-001',
	'sco-gb',
	'sk-001',
	'sk-sk',
	'sl-001',
	'sl-si',
	'ta-001',
	'te-001',
	'tl-001',
	'wuu-001',
	'yue-001',
	'bh-001',
	'nb-001',
	'nb-no',
	'pl-001',
	'uk-001',
	'fr-be',
	'fr-lu',
	'nl-be',
	'bg-001',
	'bg-bg',
	'cs-001',
	'cs-cz',
	'el-001',
	'el-gr',
	'el-cy',
	'eu-001',
	'eu-es',
	'et-ee',
	'fa-001',
	'ga-001',
	'ga-ie',
	'gd-001',
	'gd-gb',
	'gu-001',
	'ha-001',
	'he-001',
	'hr-001',
	'hr-hr',
	'hu-001',
	'hu-hu',
	'jv-001',
	'km-001',
	'km-kh',
	'pa-001',
	'bho-in',
	'bho-001',
	'fa-ir',
	'gu-in',
	'ha-ng',
	'kn-in',
	'mr-in',
	'pcm-ng',
	'ta-in',
	'te-in',
	'tl-ph',
	'wuu-cn',
	'yue-hk'
];

import { cp, mkdir, rm, readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const book = resolve(process.env.BOOK ?? join(siteRoot, '..'));

if (!existsSync(book)) {
	console.error(`No book found at ${book}. Set BOOK=/path/to/digital-health-metrics.`);
	process.exit(1);
}

// Files copied verbatim into content/, when present. The book may not have
// published all of these yet (a sibling process may still be populating the
// monorepo), so each one is optional rather than fatal when missing.
const rootFiles = ['README.md', 'CITATION.cff', 'GLOSSARY.md'];

const contentDir = join(siteRoot, 'content');
await rm(contentDir, { recursive: true, force: true });
await mkdir(contentDir, { recursive: true });

let count = 0;

for (const file of rootFiles) {
	const from = join(book, file);
	if (!existsSync(from)) {
		console.warn(`skip (missing): ${file}`);
		continue;
	}
	await cp(from, join(contentDir, file));
	count += 1;
}

/**
 * This locale's topics directory name: `topics` if present (the English
 * locales), else the locale's single translated subdirectory (e.g. `temas`).
 * @param {string} localeFrom
 */
async function findTopicsDirName(localeFrom) {
	if (existsSync(join(localeFrom, 'topics'))) return 'topics';
	const dirs = (await readdir(localeFrom, { withFileTypes: true })).filter(
		(e) => e.isDirectory() && !e.name.startsWith('.')
	);
	return dirs.length === 1 ? dirs[0].name : '';
}

const localesDir = join(book, 'locales');
if (!existsSync(localesDir)) {
	console.warn(`No locales/ directory found at ${localesDir} yet — syncing 0 topics.`);
}

// Guard against the private authoring locale leaking in even if it were ever
// added to PUBLIC_LOCALES by mistake.
const localeNames = PUBLIC_LOCALES.filter((locale) => locale !== 'en-gb-oxendict');

for (const locale of localeNames) {
	const localeFrom = join(localesDir, locale);
	if (!existsSync(localeFrom)) {
		console.warn(`skip (missing): locales/${locale}/ (not published by the book yet)`);
		continue;
	}

	// This locale's own translated index.md (the book's per-locale README,
	// read by book.js's readmeSource/localizedIndex) — vendored even when
	// still an empty placeholder, so the site's fallback-to-canonical logic
	// sees "no content" rather than a missing file.
	//
	// The book translates the `topics` directory name per locale (e.g. es-es
	// uses `temas/`), but the site's routes and content paths are always
	// `topics/`. So find this locale's topics directory (`topics/` itself for
	// the English locales, otherwise the locale's one subdirectory), and
	// rewrite the index.md's `](<dir>/<slug>/)` links back to `](topics/...)`.
	const topicsDirName = await findTopicsDirName(localeFrom);
	const localeIndexFrom = join(localeFrom, 'index.md');
	if (existsSync(localeIndexFrom)) {
		const localeDirTo = join(contentDir, 'locales', locale);
		await mkdir(localeDirTo, { recursive: true });
		let indexSource = await readFile(localeIndexFrom, 'utf8');
		if (topicsDirName && topicsDirName !== 'topics') {
			indexSource = indexSource.replaceAll(`](${topicsDirName}/`, '](topics/');
		}
		await writeFile(join(localeDirTo, 'index.md'), indexSource);
		count += 1;
	}

	const topicsFrom = topicsDirName ? join(localeFrom, topicsDirName) : '';
	if (!topicsDirName || !existsSync(topicsFrom)) {
		console.warn(`skip (missing): locales/${locale}/ topics directory`);
		continue;
	}
	const topicsTo = join(contentDir, 'locales', locale, 'topics');
	await mkdir(topicsTo, { recursive: true });
	for (const entry of await readdir(topicsFrom, { withFileTypes: true })) {
		if (!entry.isDirectory()) continue; // topics are directories: <slug>/index.md + .locale-peer-id
		const slugFrom = join(topicsFrom, entry.name);
		const slugTo = join(topicsTo, entry.name);
		await mkdir(slugTo, { recursive: true });
		const indexFrom = join(slugFrom, 'index.md');
		const peerIdFrom = join(slugFrom, '.locale-peer-id');
		if (existsSync(indexFrom)) {
			await cp(indexFrom, join(slugTo, 'index.md'));
			count += 1;
		}
		if (existsSync(peerIdFrom)) {
			// Vendored under a non-dotfile name: Vite's import.meta.glob silently
			// excludes dotfiles from matching, even an explicit literal filename,
			// so a hidden file here would be invisible to content.js's glob.
			await cp(peerIdFrom, join(slugTo, 'peer-id.txt'));
			count += 1;
		}
		// README.md is a symlink to index.md in the book; the site reads index.md
		// directly and doesn't need the symlink vendored.
	}
}

console.log(
	`Synced ${count} file(s) from ${book} across ${localeNames.length} public locale(s) (${localeNames.join(', ')}).`
);
