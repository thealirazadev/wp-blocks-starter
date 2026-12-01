/**
 * Deprecated versions of the Callout block's saved markup.
 *
 * Each entry freezes the attributes, supports and `save` output of one past
 * version, so posts saved with that markup still validate and are upgraded to
 * the current `save` the next time they are edited. Newest version first.
 * Never edit an entry once it has shipped: add a new one instead, and copy
 * the helpers it depends on rather than importing the current ones, so a
 * later change to `constants.ts` cannot alter what an old version produced.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/block-api/block-deprecation/
 */
import { RichText, useBlockProps } from '@wordpress/block-editor';
import { createElement } from '@wordpress/element';

import type { CalloutAttributes, HeadingLevel, IconName } from './types';

interface DeprecatedSaveProps {
	attributes: CalloutAttributes;
}

const V1_ICON_PATHS: Record< IconName, string > = {
	info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2Zm0-8h-2V7h2Z',
	success:
		'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.5 14.5-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4Z',
	warning: 'M12 2 1 21h22Zm1 15h-2v-2h2Zm0-4h-2V9h2Z',
	tip: 'M9 21h6v-1H9Zm3-19a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z',
};
const V1_ICONS = Object.keys( V1_ICON_PATHS ) as IconName[];
const V1_HEADING_LEVELS: HeadingLevel[] = [ 2, 3, 4 ];

const v1Attributes = {
	heading: {
		type: 'string',
		source: 'html',
		selector: '.wpbs-callout__heading',
		default: '',
	},
	body: {
		type: 'string',
		source: 'html',
		selector: '.wpbs-callout__body',
		default: '',
	},
	icon: {
		type: 'string',
		default: 'info',
	},
	accentColor: {
		type: 'string',
		default: '',
	},
	headingLevel: {
		type: 'number',
		default: 2,
	},
} as const;

const v1Supports = {
	html: false,
	color: {
		background: true,
		text: true,
	},
	spacing: {
		margin: true,
		padding: true,
	},
} as const;

/**
 * Version 1 (plugin 1.0.0): always saved the heading and body elements, even
 * when they were empty, which left a blank `<h2>` in the published page.
 *
 * @param props            Save props.
 * @param props.attributes Block attributes.
 */
function saveV1( { attributes }: DeprecatedSaveProps ) {
	const { heading, body, accentColor } = attributes;
	const icon: IconName = V1_ICONS.includes( attributes.icon )
		? attributes.icon
		: 'info';
	const roundedLevel =
		typeof attributes.headingLevel === 'number'
			? Math.round( attributes.headingLevel )
			: NaN;
	const headingLevel: HeadingLevel = (
		V1_HEADING_LEVELS as number[]
	 ).includes( roundedLevel )
		? ( roundedLevel as HeadingLevel )
		: 2;
	const accentVar =
		typeof accentColor === 'string' && /^[a-z0-9-]+$/.test( accentColor )
			? `var(--wp--preset--color--${ accentColor })`
			: undefined;

	return createElement(
		'div',
		useBlockProps.save( {
			className: `wpbs-callout wpbs-callout--icon-${ icon }`,
			style: accentVar
				? ( { '--wpbs-callout-accent': accentVar } as Record<
						string,
						string
				  > )
				: undefined,
		} ),
		createElement(
			'svg',
			{
				className: 'wpbs-callout__icon',
				viewBox: '0 0 24 24',
				width: 24,
				height: 24,
				fill: 'currentColor',
				focusable: 'false',
				'aria-hidden': 'true',
			},
			createElement( 'path', { d: V1_ICON_PATHS[ icon ] } )
		),
		createElement(
			'div',
			{ className: 'wpbs-callout__content' },
			createElement( RichText.Content, {
				tagName: `h${ headingLevel }`,
				className: 'wpbs-callout__heading',
				value: heading,
			} ),
			createElement( RichText.Content, {
				tagName: 'p',
				className: 'wpbs-callout__body',
				value: body,
			} )
		)
	);
}

const deprecated = [
	{
		attributes: v1Attributes,
		supports: v1Supports,
		save: saveV1,
	},
];

export default deprecated;
