import * as mockElement from '@wordpress/element';

import metadata from './block.json';
import CalloutEdit from './edit';
import type { CalloutAttributes } from './types';

// Jest provides these globals at runtime; the shared type shim does not
// declare them yet.
declare const jest: typeof import('@jest/globals').jest;
declare const afterEach: typeof import('@jest/globals').afterEach;

type RichTextProps = {
	className?: string;
	identifier?: string;
	tagName?: string;
	value?: string;
	onChange?: ( value: string ) => void;
	__unstableOnSplitAtEnd?: () => void;
};

// Records the props of every RichText the edit component renders. The real
// block editor pulls in ESM-only packages Jest cannot load, and these tests
// only need to see what the callout hands to RichText, plus an element that
// receives the forwarded ref the way the real editable field does.
const mockRichTextProps: RichTextProps[] = [];

jest.mock( '@wordpress/block-editor', () => {
	const RichText = Object.assign(
		mockElement.forwardRef< HTMLElement, RichTextProps >(
			( props, ref ) => {
				mockRichTextProps.push( props );
				return mockElement.createElement( props.tagName ?? 'div', {
					ref,
					className: props.className,
					// jsdom does not implement contenteditable, so give the
					// stand-in a tab stop to make it focusable like the real
					// editable field is in a browser.
					tabIndex: 0,
				} );
			}
		),
		{ Content: () => null }
	);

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

let cleanup: ( () => void ) | null = null;

afterEach( () => {
	cleanup?.();
	cleanup = null;
	document.getSelection()?.removeAllRanges();
} );

function renderEdit( setAttributes = jest.fn() ) {
	mockRichTextProps.length = 0;

	const container = document.createElement( 'div' );
	document.body.appendChild( container );
	const root = mockElement.createRoot( container );

	mockElement.flushSync( () => {
		root.render(
			mockElement.createElement( CalloutEdit, {
				attributes,
				setAttributes,
			} )
		);
	} );

	cleanup = () => {
		root.unmount();
		container.remove();
	};

	return { container, setAttributes };
}

function renderField( container: HTMLElement, identifier: string ) {
	const props = mockRichTextProps.find(
		( candidate ) => candidate.identifier === identifier
	);
	const node = container.querySelector< HTMLElement >(
		`.wpbs-callout__${ identifier }`
	);
	if ( ! props || ! node ) {
		throw new Error( `The ${ identifier } field was not rendered` );
	}
	return { props, node };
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
			const { setAttributes } = renderEdit();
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

describe( 'CalloutEdit keyboard flow', () => {
	it( 'moves the caret to the start of the body on Enter at the end of the heading', () => {
		const { container } = renderEdit();
		const heading = renderField( container, 'heading' );
		const body = renderField( container, 'body' );
		heading.node.focus();

		expect( heading.props.__unstableOnSplitAtEnd ).toEqual(
			expect.any( Function )
		);

		heading.props.__unstableOnSplitAtEnd?.();

		const { ownerDocument } = body.node;
		const selection = ownerDocument.getSelection();

		expect( ownerDocument.activeElement ).toBe( body.node );
		expect( selection?.isCollapsed ).toBe( true );
		expect( selection?.anchorNode ).toBe( body.node );
		expect( selection?.anchorOffset ).toBe( 0 );
	} );

	it( 'keeps line breaks in the body instead of leaving the field', () => {
		const { container } = renderEdit();

		expect(
			renderField( container, 'body' ).props.__unstableOnSplitAtEnd
		).toBeUndefined();
	} );
} );

describe( 'CalloutEdit icon', () => {
	it( 'shows the icon as the same class-styled element the block saves', () => {
		const { container } = renderEdit();
		const icon = container.querySelector( '.wpbs-callout__icon' );

		expect( container.querySelector( 'svg' ) ).toBeNull();
		expect( icon?.tagName ).toBe( 'SPAN' );
		expect( icon?.getAttribute( 'aria-hidden' ) ).toBe( 'true' );
		expect(
			container.querySelector( '.wpbs-callout--icon-tip' )
		).not.toBeNull();
	} );
} );
