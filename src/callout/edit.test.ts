import { createElement, renderToString } from '@wordpress/element';

import metadata from './block.json';
import CalloutEdit from './edit';
import type { CalloutAttributes } from './types';

// Jest provides this global at runtime; the shared type shim does not
// declare it yet.
declare const jest: typeof import('@jest/globals').jest;

type RichTextProps = {
	identifier?: string;
	value?: string;
	onChange?: ( value: string ) => void;
};

// Records the props of every RichText the edit component renders. The real
// block editor pulls in ESM-only packages Jest cannot load, and these tests
// only need to see what the callout hands to RichText.
const mockRichTextProps: RichTextProps[] = [];

jest.mock( '@wordpress/block-editor', () => {
	const RichText = ( props: RichTextProps ) => {
		mockRichTextProps.push( props );
		return null;
	};
	RichText.Content = () => null;

	return {
		BlockControls: () => null,
		HeadingLevelDropdown: () => null,
		InspectorControls: () => null,
		PanelColorSettings: () => null,
		RichText,
		useBlockProps: ( props: Record< string, unknown > ) => props,
		useSettings: () => [ [] ],
	};
} );

jest.mock( '@wordpress/components', () => ( {
	PanelBody: () => null,
	PanelRow: () => null,
	SelectControl: () => null,
	ToolbarGroup: () => null,
} ) );

const attributes: CalloutAttributes = {
	heading: 'Heads up',
	body: 'Read this <strong>first</strong>.',
	icon: 'tip',
	accentColor: '',
	headingLevel: 3,
};

function renderEdit( setAttributes = jest.fn() ) {
	mockRichTextProps.length = 0;
	renderToString(
		createElement( CalloutEdit, { attributes, setAttributes } )
	);
	return setAttributes;
}

const richTextAttributeKeys = Object.entries( metadata.attributes )
	.filter(
		( [ , schema ] ) => 'source' in schema && schema.source === 'html'
	)
	.map( ( [ name ] ) => name );

describe( 'CalloutEdit rich text fields', () => {
	it( 'gives every field the identifier of the attribute it edits', () => {
		renderEdit();

		expect(
			mockRichTextProps.map( ( props ) => props.identifier )
		).toEqual( [ 'heading', 'body' ] );
		expect( richTextAttributeKeys ).toEqual( [ 'heading', 'body' ] );
	} );

	it.each( [ 'heading', 'body' ] as const )(
		'reads and writes the %s attribute through its identified field',
		( key ) => {
			const setAttributes = renderEdit();
			const field = mockRichTextProps.find(
				( props ) => props.identifier === key
			);

			expect( field?.value ).toBe( attributes[ key ] );

			field?.onChange?.( 'Updated' );

			expect( setAttributes ).toHaveBeenCalledTimes( 1 );
			expect( setAttributes ).toHaveBeenCalledWith( {
				[ key ]: 'Updated',
			} );
		}
	);
} );
