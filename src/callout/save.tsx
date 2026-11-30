import { RichText, useBlockProps } from '@wordpress/block-editor';
import { createElement } from '@wordpress/element';

import {
	accentSlugToCSSVar,
	clampHeadingLevel,
	DEFAULT_ICON,
	hasRichTextContent,
	isValidIcon,
} from './constants';
import CalloutIcon from './icons';
import type { CalloutAttributes } from './types';

const CALLOUT_CLASS = 'wpbs-callout';

interface CalloutSaveProps {
	attributes: CalloutAttributes;
}

export default function CalloutSave( { attributes }: CalloutSaveProps ) {
	const { heading, body, accentColor } = attributes;
	const icon = isValidIcon( attributes.icon )
		? attributes.icon
		: DEFAULT_ICON;
	const headingLevel = clampHeadingLevel( attributes.headingLevel );
	const accentVar = accentSlugToCSSVar( accentColor );

	return createElement(
		'div',
		useBlockProps.save( {
			className: `${ CALLOUT_CLASS } ${ CALLOUT_CLASS }--icon-${ icon }`,
			style: accentVar
				? ( { '--wpbs-callout-accent': accentVar } as Record<
						string,
						string
				  > )
				: undefined,
		} ),
		createElement( CalloutIcon, {
			name: icon,
			className: 'wpbs-callout__icon',
		} ),
		createElement(
			'div',
			{ className: 'wpbs-callout__content' },
			// Empty fields are left out of the saved markup: an empty <hN>
			// is announced by screen readers as a blank heading and shows
			// up in the document outline, and an empty <p> adds a stray gap.
			hasRichTextContent( heading ) &&
				createElement( RichText.Content, {
					tagName: `h${ headingLevel }`,
					className: 'wpbs-callout__heading',
					value: heading,
				} ),
			hasRichTextContent( body ) &&
				createElement( RichText.Content, {
					tagName: 'p',
					className: 'wpbs-callout__body',
					value: body,
				} )
		)
	);
}
