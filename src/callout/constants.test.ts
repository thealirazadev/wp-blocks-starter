import {
	accentSlugToCSSVar,
	clampHeadingLevel,
	hasRichTextContent,
	isValidIcon,
} from './constants';

describe( 'isValidIcon', () => {
	it( 'accepts known icon names', () => {
		expect( isValidIcon( 'success' ) ).toBe( true );
	} );

	it( 'rejects unknown or non-string values', () => {
		expect( isValidIcon( 'danger' ) ).toBe( false );
		expect( isValidIcon( undefined ) ).toBe( false );
	} );
} );

describe( 'clampHeadingLevel', () => {
	it( 'passes through allowed levels', () => {
		expect( clampHeadingLevel( 3 ) ).toBe( 3 );
	} );

	it( 'falls back to the default for out-of-range or invalid values', () => {
		expect( clampHeadingLevel( 1 ) ).toBe( 2 );
		expect( clampHeadingLevel( 6 ) ).toBe( 2 );
		expect( clampHeadingLevel( 'h3' ) ).toBe( 2 );
	} );

	it( 'rounds fractional levels before checking the range', () => {
		expect( clampHeadingLevel( 3.4 ) ).toBe( 3 );
		expect( clampHeadingLevel( 3.6 ) ).toBe( 4 );
		expect( clampHeadingLevel( 4.5 ) ).toBe( 2 );
		expect( clampHeadingLevel( NaN ) ).toBe( 2 );
	} );
} );

describe( 'accentSlugToCSSVar', () => {
	it( 'maps a valid slug to a preset custom property', () => {
		expect( accentSlugToCSSVar( 'accent-1' ) ).toBe(
			'var(--wp--preset--color--accent-1)'
		);
	} );

	it( 'returns undefined for an empty or invalid slug', () => {
		expect( accentSlugToCSSVar( '' ) ).toBeUndefined();
		expect( accentSlugToCSSVar( 'Not Valid!' ) ).toBeUndefined();
	} );
} );

describe( 'hasRichTextContent', () => {
	it( 'accepts text and inline markup', () => {
		expect( hasRichTextContent( 'Hello' ) ).toBe( true );
		expect( hasRichTextContent( '<strong>Hi</strong>' ) ).toBe( true );
		expect( hasRichTextContent( '  padded  ' ) ).toBe( true );
	} );

	it( 'treats empty, whitespace and non-breaking spaces as empty', () => {
		expect( hasRichTextContent( '' ) ).toBe( false );
		expect( hasRichTextContent( '   ' ) ).toBe( false );
		expect( hasRichTextContent( '&nbsp;' ) ).toBe( false );
		expect( hasRichTextContent( '\u00a0 &nbsp; ' ) ).toBe( false );
	} );

	it( 'treats missing values as empty and stringifies rich-text objects', () => {
		expect( hasRichTextContent( undefined ) ).toBe( false );
		expect( hasRichTextContent( null ) ).toBe( false );
		expect(
			hasRichTextContent( { toString: () => '<em>rich</em>' } )
		).toBe( true );
		expect( hasRichTextContent( { toString: () => '' } ) ).toBe( false );
	} );
} );
