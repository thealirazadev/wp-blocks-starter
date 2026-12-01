import {
	createBlock,
	getBlockDefaultClassName,
	parse,
	registerBlockType,
	serialize,
	unregisterBlockType,
} from '@wordpress/blocks';
import { addFilter, removeFilter } from '@wordpress/hooks';

import metadata from './block.json';
import deprecated from './deprecated';
import CalloutSave from './save';

// The real @wordpress/block-editor package pulls in ESM-only dependencies
// that Jest cannot load without transforming node_modules. Save only needs
// two of its exports, so stand them in with the same behaviour core uses:
// `useBlockProps.save` is @wordpress/blocks' own getBlockProps, and
// `RichText.Content` prints the stored HTML string inside its tag unescaped.
jest.mock( '@wordpress/block-editor', () => {
	const { createElement } =
		jest.requireActual< typeof import('@wordpress/element') >(
			'@wordpress/element'
		);
	const { __unstableGetBlockProps } = jest.requireActual< {
		__unstableGetBlockProps: (
			props?: Record< string, unknown >
		) => Record< string, unknown >;
	} >( '@wordpress/blocks' );

	const Content = ( {
		tagName,
		value,
		...props
	}: {
		tagName: string;
		value?: string;
	} ) =>
		createElement( tagName, {
			...props,
			dangerouslySetInnerHTML: { __html: value ?? '' },
		} );

	const useBlockProps = () => ( {} );
	useBlockProps.save = __unstableGetBlockProps;

	return { RichText: { Content }, useBlockProps };
} );

// Loading the real block-editor would also register its save-props filters.
// Only the generated `wp-block-*` class matters for this block's markup, so
// add that one the same way core's generated-class-name hook does.
const CLASS_NAME_FILTER = 'wp-blocks-starter/test/generated-class-name';

function addGeneratedClassName(
	extraProps: { className?: string },
	blockType: { name: string }
) {
	const classes = new Set( [
		getBlockDefaultClassName( blockType.name ),
		...( extraProps.className ?? '' ).split( ' ' ).filter( Boolean ),
	] );

	return { ...extraProps, className: [ ...classes ].join( ' ' ) };
}

const BLOCK_NAME = metadata.name;

/**
 * Markup exactly as plugin 1.0.0 saved it for a callout with no heading, an
 * empty body and the default settings.
 */
const V1_EMPTY_MARKUP =
	'<!-- wp:wp-blocks-starter/callout -->\n' +
	'<div class="wp-block-wp-blocks-starter-callout wpbs-callout wpbs-callout--icon-info">' +
	'<svg class="wpbs-callout__icon" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" focusable="false" aria-hidden="true">' +
	'<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2Zm0-8h-2V7h2Z"></path></svg>' +
	'<div class="wpbs-callout__content">' +
	'<h2 class="wpbs-callout__heading"></h2>' +
	'<p class="wpbs-callout__body"></p>' +
	'</div></div>\n' +
	'<!-- /wp:wp-blocks-starter/callout -->';

/**
 * Markup as plugin 1.0.0 saved it for a callout with only body text, a tip
 * icon, an h3 level and an accent color.
 */
const V1_BODY_ONLY_MARKUP =
	'<!-- wp:wp-blocks-starter/callout {"icon":"tip","accentColor":"accent-1","headingLevel":3} -->\n' +
	'<div class="wp-block-wp-blocks-starter-callout wpbs-callout wpbs-callout--icon-tip" style="--wpbs-callout-accent:var(--wp--preset--color--accent-1)">' +
	'<svg class="wpbs-callout__icon" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" focusable="false" aria-hidden="true">' +
	'<path d="M9 21h6v-1H9Zm3-19a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z"></path></svg>' +
	'<div class="wpbs-callout__content">' +
	'<h3 class="wpbs-callout__heading"></h3>' +
	'<p class="wpbs-callout__body">Read the <strong>docs</strong> first.</p>' +
	'</div></div>\n' +
	'<!-- /wp:wp-blocks-starter/callout -->';

/**
 * Markup as plugin 1.0.0 saved it for a callout with both fields filled. The
 * current save must produce exactly this, so existing content is untouched.
 */
const V1_FILLED_MARKUP =
	'<!-- wp:wp-blocks-starter/callout -->\n' +
	'<div class="wp-block-wp-blocks-starter-callout wpbs-callout wpbs-callout--icon-info">' +
	'<svg class="wpbs-callout__icon" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" focusable="false" aria-hidden="true">' +
	'<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2Zm0-8h-2V7h2Z"></path></svg>' +
	'<div class="wpbs-callout__content">' +
	'<h2 class="wpbs-callout__heading">Both set</h2>' +
	'<p class="wpbs-callout__body">Body text.</p>' +
	'</div></div>\n' +
	'<!-- /wp:wp-blocks-starter/callout -->';

function serializeCallout( attributes: Record< string, unknown > ): string {
	return serialize( createBlock( BLOCK_NAME, attributes ) );
}

beforeAll( () => {
	addFilter(
		'blocks.getSaveContent.extraProps',
		CLASS_NAME_FILTER,
		addGeneratedClassName
	);
	registerBlockType( BLOCK_NAME, {
		...metadata,
		edit: () => null,
		save: CalloutSave,
		deprecated,
	} );
} );

afterAll( () => {
	unregisterBlockType( BLOCK_NAME );
	removeFilter( 'blocks.getSaveContent.extraProps', CLASS_NAME_FILTER );
} );

describe( 'Callout save', () => {
	it( 'omits an empty heading', () => {
		const html = serializeCallout( { body: 'Body only.' } );

		expect( html ).not.toContain( 'wpbs-callout__heading' );
		expect( html ).not.toMatch( /<h[2-4]/ );
		expect( html ).toContain(
			'<p class="wpbs-callout__body">Body only.</p>'
		);
	} );

	it( 'omits an empty or whitespace-only body', () => {
		const html = serializeCallout( {
			heading: 'Heads up',
			body: ' &nbsp; ',
		} );

		expect( html ).toContain(
			'<h2 class="wpbs-callout__heading">Heads up</h2>'
		);
		expect( html ).not.toContain( 'wpbs-callout__body' );
	} );

	it( 'keeps the icon and content wrapper when both fields are empty', () => {
		const html = serializeCallout( {} );

		expect( html ).toContain( 'class="wpbs-callout__icon"' );
		expect( html ).toContain( '<div class="wpbs-callout__content"></div>' );
	} );

	it( 'round-trips filled content as a valid block', () => {
		const html = serializeCallout( {
			heading: 'Note',
			body: 'Line with a <a href="https://example.com">link</a>.',
			icon: 'warning',
			headingLevel: 4,
			accentColor: 'contrast',
		} );
		const [ block ] = parse( html );

		expect( block.isValid ).toBe( true );
		expect( block.attributes ).toMatchObject( {
			heading: 'Note',
			body: 'Line with a <a href="https://example.com">link</a>.',
			icon: 'warning',
			headingLevel: 4,
			accentColor: 'contrast',
		} );
	} );

	it( 'round-trips a callout with no heading as a valid block', () => {
		const [ block ] = parse( serializeCallout( { body: 'Only body.' } ) );

		expect( block.isValid ).toBe( true );
		expect( block.attributes ).toMatchObject( {
			heading: '',
			body: 'Only body.',
		} );
	} );
} );

describe( 'Callout deprecations', () => {
	// The parser wraps its upgrade report in a collapsed console group, which
	// jest-console does not intercept; keep it out of the test output.
	const groupSpies: Array< { mockRestore: () => void } > = [];

	beforeAll( () => {
		groupSpies.push(
			jest
				.spyOn( console, 'groupCollapsed' )
				.mockImplementation( () => {} ),
			jest.spyOn( console, 'groupEnd' ).mockImplementation( () => {} )
		);
	} );

	afterAll( () => {
		groupSpies.forEach( ( spy ) => spy.mockRestore() );
	} );

	it( 'upgrades 1.0.0 markup with empty fields without a validation error', () => {
		const [ block ] = parse( V1_EMPTY_MARKUP );

		// The parser reports a successful deprecation upgrade on console.info.
		expect( console ).toHaveInformed();
		expect( block.isValid ).toBe( true );
		expect( block.attributes ).toMatchObject( {
			heading: '',
			body: '',
			icon: 'info',
		} );

		const upgraded = serialize( block );
		expect( upgraded ).not.toContain( 'wpbs-callout__heading' );
		expect( upgraded ).not.toContain( 'wpbs-callout__body' );
	} );

	it( 'keeps attributes when upgrading 1.0.0 markup with only a body', () => {
		const [ block ] = parse( V1_BODY_ONLY_MARKUP );

		expect( console ).toHaveInformed();
		expect( block.isValid ).toBe( true );
		expect( block.attributes ).toMatchObject( {
			heading: '',
			body: 'Read the <strong>docs</strong> first.',
			icon: 'tip',
			headingLevel: 3,
			accentColor: 'accent-1',
		} );

		const upgraded = serialize( block );
		expect( upgraded ).not.toMatch( /<h3/ );
		expect( upgraded ).toContain(
			'style="--wpbs-callout-accent:var(--wp--preset--color--accent-1)"'
		);
		expect( parse( upgraded )[ 0 ].isValid ).toBe( true );
	} );

	it( 'leaves filled 1.0.0 markup byte-for-byte unchanged', () => {
		const [ block ] = parse( V1_FILLED_MARKUP );

		expect( block.isValid ).toBe( true );
		expect( serialize( block ) ).toBe( V1_FILLED_MARKUP );
	} );
} );
