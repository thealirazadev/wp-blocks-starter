import { createElement } from '@wordpress/element';

/**
 * Empty, decorative placeholder for the callout icon. The glyph itself is
 * drawn by the stylesheet as a CSS mask, picked by the block's
 * `wpbs-callout--icon-{name}` modifier class, and filled with the accent
 * color.
 *
 * The saved markup deliberately holds no inline SVG: WordPress strips `<svg>`
 * from post content saved by users without the unfiltered_html capability
 * (authors, contributors, and everyone but super admins on multisite), which
 * removed the icon and made the block fail validation on reload. A `<span>`
 * with a class and `aria-hidden` passes that filter unchanged.
 *
 * @param props           Component props.
 * @param props.className Class name for the placeholder element.
 */
export default function CalloutIcon( { className }: { className: string } ) {
	return createElement( 'span', {
		className,
		'aria-hidden': 'true',
	} );
}
