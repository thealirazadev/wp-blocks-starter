import * as blocks from '@wordpress/blocks';

import metadata from './block.json';
import { HEADING_LEVELS, ICON_OPTIONS } from './constants';

// The local type shim only declares what the editor code uses, so describe
// the one parser helper these tests call here.
const { getBlockAttributes } = blocks as unknown as {
	getBlockAttributes: (
		blockType: { name: string; attributes: Record< string, unknown > },
		innerHTML: string,
		attributes?: Record< string, unknown >
	) => Record< string, unknown >;
};

const blockType = {
	name: metadata.name,
	attributes: metadata.attributes,
};

describe( 'Callout block metadata', () => {
	it( 'declares the modern block identity', () => {
		expect( metadata ).toMatchObject( {
			apiVersion: 3,
			name: 'wp-blocks-starter/callout',
			textdomain: 'wp-blocks-starter',
		} );
	} );

	it( 'restricts icon and heading level to the values the block renders', () => {
		expect( metadata.attributes.icon.enum ).toEqual(
			ICON_OPTIONS.map( ( option ) => option.value )
		);
		expect( metadata.attributes.headingLevel.enum ).toEqual(
			HEADING_LEVELS
		);
		expect( metadata.attributes.icon.enum ).toContain(
			metadata.attributes.icon.default
		);
		expect( metadata.attributes.headingLevel.enum ).toContain(
			metadata.attributes.headingLevel.default
		);
	} );

	it( 'marks only the editable text as content', () => {
		const contentAttributes = Object.entries( metadata.attributes )
			.filter(
				( [ , schema ] ) =>
					( schema as { role?: string } ).role === 'content'
			)
			.map( ( [ name ] ) => name );

		expect( contentAttributes ).toEqual( [ 'heading', 'body' ] );
	} );

	it( 'gives the inserter a preview example built from valid attributes', () => {
		const example = metadata.example.attributes as Record<
			string,
			unknown
		>;

		expect( Object.keys( example ) ).toEqual(
			expect.arrayContaining( [ 'heading', 'body' ] )
		);
		Object.keys( example ).forEach( ( name ) =>
			expect( metadata.attributes ).toHaveProperty( name )
		);
		expect( metadata.attributes.icon.enum ).toContain( example.icon );
		expect( example.heading ).toEqual( expect.stringMatching( /\S/ ) );
		expect( example.body ).toEqual( expect.stringMatching( /\S/ ) );
	} );
} );

describe( 'Callout attribute parsing', () => {
	it( 'keeps supported icon and heading level values', () => {
		const attributes = getBlockAttributes( blockType, '', {
			icon: 'warning',
			headingLevel: 4,
			accentColor: 'vivid-red',
		} );

		expect( attributes ).toMatchObject( {
			icon: 'warning',
			headingLevel: 4,
			accentColor: 'vivid-red',
		} );
	} );

	it.each( [
		[ 'an unknown icon', { icon: 'danger' }, 'icon', 'info' ],
		[ 'an icon of the wrong type', { icon: 3 }, 'icon', 'info' ],
		[ 'an h1 heading', { headingLevel: 1 }, 'headingLevel', 2 ],
		[ 'an h6 heading', { headingLevel: 6 }, 'headingLevel', 2 ],
		[ 'a string level', { headingLevel: '3' }, 'headingLevel', 2 ],
	] )(
		'falls back to the default for %s',
		( _label, commentAttributes, key, expected ) => {
			const attributes = getBlockAttributes(
				blockType,
				'',
				commentAttributes
			);

			expect( attributes[ key ] ).toBe( expected );
		}
	);
} );
