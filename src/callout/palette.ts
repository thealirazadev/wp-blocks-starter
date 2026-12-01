/**
 * Theme palette helpers for the accent color control.
 *
 * WordPress does not use a preset's slug verbatim in CSS: `theme.json`
 * presets become custom properties named after the kebab-cased slug
 * (`_wp_to_kebab_case()` in PHP, `kebabCase()` in the editor), so a palette
 * entry with the slug `palette1` is exposed as `--wp--preset--color--palette-1`
 * and `primaryDark` as `--wp--preset--color--primary-dark`. The block stores
 * the kebab-cased form, which is exactly the CSS variable suffix.
 */

export interface PaletteColor {
	name: string;
	slug: string;
	color: string;
}

// The split rules WordPress uses for preset slugs, in order. Ordinals such as
// `1st` or `4th` are kept together, digits are split from letters, and
// camelCase or PascalCase boundaries become word breaks.
const SLUG_SPLIT_PATTERNS: RegExp[] = [
	/(?!(?:1ST|2ND|3RD|[4-9]TH)(?![a-z]))([a-z0-9])([A-Z])/g,
	/(?!(?:1st|2nd|3rd|[4-9]th)(?![a-z]))([0-9])([a-z])/g,
	/([A-Za-z])([0-9])/g,
	/([A-Z])([A-Z][a-z])/g,
];
const SLUG_STRIP_PATTERN = /[^A-Z0-9]+/gi;
const WORD_BREAK = '\0';

/**
 * Convert a preset slug to the kebab-case form WordPress uses in the
 * preset's CSS custom property and class names.
 *
 * @param slug Preset slug as declared in theme.json.
 */
export function toPresetSlug( slug: string ): string {
	const marked = SLUG_SPLIT_PATTERNS.reduce(
		( value, pattern ) => value.replace( pattern, `$1${ WORD_BREAK }$2` ),
		slug.replace( /['’]/, '' )
	).replace( SLUG_STRIP_PATTERN, WORD_BREAK );

	return marked
		.split( WORD_BREAK )
		.filter( ( word ) => word !== '' )
		.map( ( word ) => word.toLowerCase() )
		.join( '-' );
}

/**
 * Find the palette entry an accent attribute refers to. Matches the stored
 * kebab-cased slug, and also a raw slug saved before slugs were normalized.
 *
 * @param palette     Theme color palette.
 * @param accentColor Stored accent attribute.
 */
export function findAccentEntry(
	palette: PaletteColor[],
	accentColor: string
): PaletteColor | undefined {
	if ( ! accentColor ) {
		return undefined;
	}

	return (
		palette.find( ( entry ) => entry.slug === accentColor ) ??
		palette.find( ( entry ) => toPresetSlug( entry.slug ) === accentColor )
	);
}

/**
 * Work out which accent slug to store after a palette selection.
 *
 * The color picker reports the chosen color value and, in current WordPress
 * versions, the swatch's index. Two presets can share a color value, so the
 * index decides when it is available and still points at that color.
 * Otherwise the currently stored preset wins a tie, then the first match.
 *
 * @param palette     Theme color palette the picker was given.
 * @param color       Color value reported by the picker, empty when cleared.
 * @param index       Index of the chosen swatch, when the picker reports it.
 * @param accentColor Currently stored accent attribute.
 * @return Kebab-cased preset slug, or an empty string to clear the accent.
 */
export function resolveAccentSlug(
	palette: PaletteColor[],
	color: string | undefined,
	index: number | undefined,
	accentColor: string
): string {
	if ( ! color ) {
		return '';
	}

	const indexed = typeof index === 'number' ? palette[ index ] : undefined;

	if ( indexed && indexed.color === color ) {
		return toPresetSlug( indexed.slug );
	}

	const matches = palette.filter( ( entry ) => entry.color === color );

	if ( matches.length === 0 ) {
		return '';
	}

	const current = findAccentEntry( matches, accentColor );

	return toPresetSlug( ( current ?? matches[ 0 ] ).slug );
}
