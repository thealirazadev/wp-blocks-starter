import {
	createBlock,
	getBlockDefaultClassName,
	getSaveContent,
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
 * second saved version produced exactly the same markup for filled fields.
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

/**
 * Markup as the second saved version (empty fields left out, icon still an
 * inline SVG) saved a callout with only a heading and the warning icon.
 */
const V2_HEADING_ONLY_MARKUP =
	'<!-- wp:wp-blocks-starter/callout {"icon":"warning"} -->\n' +
	'<div class="wp-block-wp-blocks-starter-callout wpbs-callout wpbs-callout--icon-warning">' +
	'<svg class="wpbs-callout__icon" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" focusable="false" aria-hidden="true">' +
	'<path d="M12 2 1 21h22Zm1 15h-2v-2h2Zm0-4h-2V9h2Z"></path></svg>' +
	'<div class="wpbs-callout__content">' +
	'<h2 class="wpbs-callout__heading">Heads up</h2>' +
	'</div></div>\n' +
	'<!-- /wp:wp-blocks-starter/callout -->';

/**
 * Markup as the second saved version saved a callout with both fields empty,
 * the success icon and an accent color.
 */
const V2_EMPTY_MARKUP =
	'<!-- wp:wp-blocks-starter/callout {"icon":"success","accentColor":"vivid-green"} -->\n' +
	'<div class="wp-block-wp-blocks-starter-callout wpbs-callout wpbs-callout--icon-success" style="--wpbs-callout-accent:var(--wp--preset--color--vivid-green)">' +
	'<svg class="wpbs-callout__icon" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" focusable="false" aria-hidden="true">' +
	'<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.5 14.5-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4Z"></path></svg>' +
	'<div class="wpbs-callout__content"></div></div>\n' +
	'<!-- /wp:wp-blocks-starter/callout -->';

/**
 * What WordPress stores when a user without the unfiltered_html capability
 * saves the markup: kses allows no `<svg>` or `<path>` in post content, so
 * both tags are removed and everything around them is kept.
 *
 * @param markup Serialized block markup with an inline SVG icon.
 */
function stripSvg( markup: string ): string {
	const stripped = markup.replace( /<svg\b[\s\S]*?<\/svg>/g, '' );

	if ( stripped === markup ) {
		throw new Error( 'The markup holds no SVG to strip' );
	}

	return stripped;
}

/**
 * The HTML between a block's opening and closing comment delimiters.
 *
 * @param markup Serialized markup of a single block.
 */
function innerHTML( markup: string ): string {
	return markup
		.replace( /^<!-- wp:[^>]*-->\n/, '' )
		.replace( /\n<!-- \/wp:[^>]*-->$/, '' );
}

/**
 * Tags the saved markup may use. All of them are in the `post` kses allow
 * list, so the block survives a save by an author or contributor intact.
 */
const KSES_SAFE_TAGS = [ 'div', 'span', 'h2', 'h3', 'h4', 'p', 'strong', 'a' ];

const ICON_CLASS_MARKUP =
	'<span class="wpbs-callout__icon" aria-hidden="true"></span>';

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

		expect( html ).toContain( ICON_CLASS_MARKUP );
		expect( html ).toContain( '<div class="wpbs-callout__content"></div>' );
	} );

	it.each( [ 'info', 'success', 'warning', 'tip' ] )(
		'saves the %s icon as an empty element styled by class, not an SVG',
		( icon ) => {
			const html = serializeCallout( {
				heading: 'Heading',
				body: 'Body.',
				icon,
			} );

			expect( html ).not.toMatch( /<svg|<path/i );
			expect( html ).toContain( `wpbs-callout--icon-${ icon }` );
			expect( html ).toContain( ICON_CLASS_MARKUP );
		}
	);

	it( 'uses only tags that kses keeps for users without unfiltered_html', () => {
		const html = serializeCallout( {
			heading: '<strong>Note</strong>',
			body: 'See <a href="https://example.com">this</a>.',
			icon: 'tip',
			headingLevel: 3,
			accentColor: 'contrast',
		} );
		const tags = [ ...html.matchAll( /<([a-z][a-z0-9]*)\b/gi ) ].map(
			( match ) => match[ 1 ].toLowerCase()
		);

		expect( tags.length ).toBeGreaterThan( 0 );
		tags.forEach( ( tag ) => expect( KSES_SAFE_TAGS ).toContain( tag ) );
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

	it( 'upgrades filled 1.0.0 markup to the icon without an SVG', () => {
		const [ block ] = parse( V1_FILLED_MARKUP );

		expect( console ).toHaveInformed();
		expect( block.isValid ).toBe( true );
		expect( block.attributes ).toMatchObject( {
			heading: 'Both set',
			body: 'Body text.',
			icon: 'info',
		} );

		const upgraded = serialize( block );
		expect( upgraded ).not.toContain( '<svg' );
		expect( upgraded ).toContain( ICON_CLASS_MARKUP );
		expect( upgraded ).toContain(
			'<h2 class="wpbs-callout__heading">Both set</h2>'
		);
		expect( parse( upgraded )[ 0 ].isValid ).toBe( true );
	} );

	it.each( [
		[ 'a heading only', V2_HEADING_ONLY_MARKUP ],
		[ 'empty fields', V2_EMPTY_MARKUP ],
		[ 'both fields filled', V1_FILLED_MARKUP ],
	] )(
		'reproduces the SVG markup the previous save stored for %s',
		( _label, markup ) => {
			const [ block ] = parse( markup );
			const [ previous ] = deprecated;

			expect( console ).toHaveInformed();
			expect(
				getSaveContent(
					{ ...previous, name: BLOCK_NAME },
					block.attributes
				)
			).toBe( innerHTML( markup ) );
		}
	);

	it( 'still reproduces the 1.0.0 markup with empty fields', () => {
		const [ block ] = parse( V1_EMPTY_MARKUP );
		const v1 = deprecated[ deprecated.length - 1 ];

		expect( console ).toHaveInformed();
		expect(
			getSaveContent( { ...v1, name: BLOCK_NAME }, block.attributes )
		).toBe( innerHTML( V1_EMPTY_MARKUP ) );
	} );

	it.each( [
		[ 'a heading only', V2_HEADING_ONLY_MARKUP ],
		[ 'empty fields and an accent', V2_EMPTY_MARKUP ],
	] )(
		'upgrades SVG markup with %s and keeps every attribute',
		( _label, markup ) => {
			const [ block ] = parse( markup );

			expect( console ).toHaveInformed();
			expect( block.isValid ).toBe( true );

			const upgraded = serialize( block );
			expect( upgraded ).not.toContain( '<svg' );
			expect( upgraded ).toContain( ICON_CLASS_MARKUP );
			expect( parse( upgraded )[ 0 ] ).toMatchObject( {
				isValid: true,
				attributes: block.attributes,
			} );
		}
	);

	it.each( [
		[ '1.0.0 markup with empty fields', V1_EMPTY_MARKUP ],
		[ '1.0.0 markup with only a body', V1_BODY_ONLY_MARKUP ],
		[ 'filled markup', V1_FILLED_MARKUP ],
		[ 'markup with a heading only', V2_HEADING_ONLY_MARKUP ],
		[ 'markup with empty fields and an accent', V2_EMPTY_MARKUP ],
	] )(
		'accepts %s whose SVG kses already removed and restores the icon',
		( _label, markup ) => {
			const [ original ] = parse( markup );
			const [ block ] = parse( stripSvg( markup ) );

			expect( console ).toHaveInformed();
			expect( block.isValid ).toBe( true );
			expect( block.attributes ).toEqual( original.attributes );

			const upgraded = serialize( block );
			expect( upgraded ).toContain( ICON_CLASS_MARKUP );
			expect( parse( upgraded )[ 0 ].isValid ).toBe( true );
		}
	);
} );
