import {
	BlockControls,
	HeadingLevelDropdown,
	RichText,
	useBlockProps,
} from '@wordpress/block-editor';
import { ToolbarGroup } from '@wordpress/components';
import { createElement, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import {
	accentSlugToCSSVar,
	clampHeadingLevel,
	DEFAULT_ICON,
	HEADING_LEVELS,
	isValidIcon,
} from './constants';
import CalloutInspector from './controls';
import { focusFieldStart } from './focus';
import CalloutIcon from './icons';
import type { CalloutAttributes } from './types';

const CALLOUT_CLASS = 'wpbs-callout';

interface CalloutEditProps {
	attributes: CalloutAttributes;
	setAttributes: ( attributes: Partial< CalloutAttributes > ) => void;
}

export default function CalloutEdit( {
	attributes,
	setAttributes,
}: CalloutEditProps ) {
	const { heading, body, accentColor } = attributes;
	const bodyRef = useRef< HTMLElement >( null );
	const icon = isValidIcon( attributes.icon )
		? attributes.icon
		: DEFAULT_ICON;
	const headingLevel = clampHeadingLevel( attributes.headingLevel );
	const accentVar = accentSlugToCSSVar( accentColor );

	return createElement(
		'div',
		useBlockProps( {
			className: `${ CALLOUT_CLASS } ${ CALLOUT_CLASS }--icon-${ icon }`,
			style: accentVar
				? ( { '--wpbs-callout-accent': accentVar } as Record<
						string,
						string
				  > )
				: undefined,
		} ),
		createElement(
			BlockControls,
			null,
			createElement(
				ToolbarGroup,
				null,
				createElement( HeadingLevelDropdown, {
					options: HEADING_LEVELS,
					value: headingLevel,
					onChange: ( value: number | undefined ) =>
						setAttributes( {
							headingLevel: clampHeadingLevel( value ),
						} ),
				} )
			)
		),
		createElement( CalloutInspector, { attributes, setAttributes } ),
		createElement( CalloutIcon, {
			name: icon,
			className: 'wpbs-callout__icon',
		} ),
		createElement(
			'div',
			{ className: 'wpbs-callout__content' },
			createElement( RichText, {
				identifier: 'heading',
				tagName: `h${ headingLevel }`,
				className: 'wpbs-callout__heading',
				value: heading,
				onChange: ( value: string ) =>
					setAttributes( { heading: value } ),
				placeholder: __( 'Callout heading…', 'wp-blocks-starter' ),
				// Enter at the end of the heading continues in the body, the
				// way it moves to the next paragraph elsewhere in the editor,
				// instead of inserting a line break into the heading.
				__unstableOnSplitAtEnd: () =>
					focusFieldStart( bodyRef.current ),
				allowedFormats: [ 'core/bold', 'core/italic', 'core/link' ],
			} ),
			createElement( RichText, {
				identifier: 'body',
				tagName: 'p',
				className: 'wpbs-callout__body',
				value: body,
				onChange: ( value: string ) => setAttributes( { body: value } ),
				placeholder: __( 'Add supporting text…', 'wp-blocks-starter' ),
				ref: bodyRef,
			} )
		)
	);
}
