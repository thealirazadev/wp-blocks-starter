import { accentSlugToCSSVar } from './constants';
import { findAccentEntry, resolveAccentSlug, toPresetSlug } from './palette';
import type { PaletteColor } from './palette';

const PALETTE: PaletteColor[] = [
	{ name: 'Base', slug: 'base', color: '#ffffff' },
	{ name: 'Background', slug: 'background', color: '#ffffff' },
	{ name: 'Palette 1', slug: 'palette1', color: '#2b6cb0' },
	{ name: 'Primary dark', slug: 'primaryDark', color: '#1a365d' },
	{ name: 'Accent 2', slug: 'accent-2', color: '#c05621' },
];

describe( 'toPresetSlug', () => {
	it( 'leaves kebab-case slugs unchanged', () => {
		expect( toPresetSlug( 'accent-2' ) ).toBe( 'accent-2' );
		expect( toPresetSlug( 'gray-100' ) ).toBe( 'gray-100' );
		expect( toPresetSlug( 'base' ) ).toBe( 'base' );
	} );

	it( 'splits digits from letters like WordPress does', () => {
		expect( toPresetSlug( 'palette1' ) ).toBe( 'palette-1' );
		expect( toPresetSlug( 'red500' ) ).toBe( 'red-500' );
		expect( toPresetSlug( 'h1Color' ) ).toBe( 'h-1-color' );
	} );

	it( 'keeps ordinals together', () => {
		expect( toPresetSlug( '1st-color' ) ).toBe( '1st-color' );
		expect( toPresetSlug( 'color4th' ) ).toBe( 'color-4th' );
	} );

	it( 'breaks camelCase, PascalCase, underscores and spaces', () => {
		expect( toPresetSlug( 'primaryDark' ) ).toBe( 'primary-dark' );
		expect( toPresetSlug( 'PrimaryDark' ) ).toBe( 'primary-dark' );
		expect( toPresetSlug( 'FOOBar' ) ).toBe( 'foo-bar' );
		expect( toPresetSlug( 'Accent_2' ) ).toBe( 'accent-2' );
		expect( toPresetSlug( 'brand blue' ) ).toBe( 'brand-blue' );
	} );

	it( 'drops apostrophes and stray separators', () => {
		expect( toPresetSlug( "editor's-pick" ) ).toBe( 'editors-pick' );
		expect( toPresetSlug( '-lead--trail-' ) ).toBe( 'lead-trail' );
	} );

	it( 'always yields a slug the CSS variable mapper accepts', () => {
		for ( const entry of PALETTE ) {
			expect(
				accentSlugToCSSVar( toPresetSlug( entry.slug ) )
			).toBeDefined();
		}

		expect( accentSlugToCSSVar( toPresetSlug( 'palette1' ) ) ).toBe(
			'var(--wp--preset--color--palette-1)'
		);
	} );
} );

describe( 'resolveAccentSlug', () => {
	it( 'stores the kebab-cased slug of the chosen preset', () => {
		expect( resolveAccentSlug( PALETTE, '#2b6cb0', 2, '' ) ).toBe(
			'palette-1'
		);
		expect( resolveAccentSlug( PALETTE, '#1a365d', undefined, '' ) ).toBe(
			'primary-dark'
		);
	} );

	it( 'uses the swatch index to tell apart presets with the same color', () => {
		expect( resolveAccentSlug( PALETTE, '#ffffff', 1, '' ) ).toBe(
			'background'
		);
		expect( resolveAccentSlug( PALETTE, '#ffffff', 0, 'background' ) ).toBe(
			'base'
		);
	} );

	it( 'ignores an index that does not point at the reported color', () => {
		expect( resolveAccentSlug( PALETTE, '#c05621', 0, '' ) ).toBe(
			'accent-2'
		);
	} );

	it( 'prefers the current preset when no index is reported', () => {
		expect(
			resolveAccentSlug( PALETTE, '#ffffff', undefined, 'background' )
		).toBe( 'background' );
		expect( resolveAccentSlug( PALETTE, '#ffffff', undefined, '' ) ).toBe(
			'base'
		);
	} );

	it( 'clears the accent when the picker is cleared or the color is unknown', () => {
		expect(
			resolveAccentSlug( PALETTE, undefined, undefined, 'base' )
		).toBe( '' );
		expect( resolveAccentSlug( PALETTE, '', 0, 'base' ) ).toBe( '' );
		expect( resolveAccentSlug( PALETTE, '#000000', undefined, '' ) ).toBe(
			''
		);
		expect( resolveAccentSlug( [], '#ffffff', 0, '' ) ).toBe( '' );
	} );
} );

describe( 'findAccentEntry', () => {
	it( 'finds the preset for a stored kebab-cased slug', () => {
		expect( findAccentEntry( PALETTE, 'palette-1' )?.name ).toBe(
			'Palette 1'
		);
		expect( findAccentEntry( PALETTE, 'primary-dark' )?.name ).toBe(
			'Primary dark'
		);
	} );

	it( 'still finds a raw slug saved before normalization', () => {
		expect( findAccentEntry( PALETTE, 'palette1' )?.name ).toBe(
			'Palette 1'
		);
	} );

	it( 'returns nothing for an empty or unknown slug', () => {
		expect( findAccentEntry( PALETTE, '' ) ).toBeUndefined();
		expect( findAccentEntry( PALETTE, 'missing' ) ).toBeUndefined();
	} );
} );
