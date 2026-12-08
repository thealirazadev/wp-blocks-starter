/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';

import { ICON_OPTIONS } from './constants';

// The icons are drawn by the stylesheet, so a new icon option that is missing
// from the stylesheet's glyph map would save fine and render as a blank box.
const stylesheet = readFileSync( join( __dirname, '_callout.scss' ), 'utf8' );

function iconPath( name: string ): string | undefined {
	const entry = new RegExp( `^\\s*${ name }:\\s*'([^']+)'`, 'm' ).exec(
		stylesheet
	);

	return entry?.[ 1 ];
}

describe( 'Callout icon styles', () => {
	it.each( ICON_OPTIONS.map( ( option ) => option.value ) )(
		'draws a glyph for the %s icon',
		( name ) => {
			expect( iconPath( name ) ).toEqual(
				expect.stringMatching( /^M[0-9 .,a-zA-Z-]+$/ )
			);
		}
	);

	it( 'gives every icon its own glyph', () => {
		const paths = ICON_OPTIONS.map( ( option ) =>
			iconPath( option.value )
		);

		expect( new Set( paths ).size ).toBe( ICON_OPTIONS.length );
	} );
} );
