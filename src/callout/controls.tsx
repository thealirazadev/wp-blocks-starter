import {
	InspectorControls,
	PanelColorSettings,
	useSettings,
} from '@wordpress/block-editor';
import { PanelBody, PanelRow, SelectControl } from '@wordpress/components';
import { createElement } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

import { ICON_OPTIONS } from './constants';
import { findAccentEntry, resolveAccentSlug } from './palette';
import type { PaletteColor } from './palette';
import type { CalloutAttributes } from './types';

interface CalloutInspectorProps {
	attributes: CalloutAttributes;
	setAttributes: ( attributes: Partial< CalloutAttributes > ) => void;
}

export default function CalloutInspector( {
	attributes,
	setAttributes,
}: CalloutInspectorProps ) {
	const { icon, accentColor } = attributes;
	// Only the active theme's color presets are offered, so the stored value
	// stays a portable slug rather than a hardcoded hex (see docs/design.md).
	const [ palette ] = useSettings( 'color.palette' ) as [
		PaletteColor[] | undefined,
	];
	const paletteColors = palette ?? [];
	const currentEntry = findAccentEntry( paletteColors, accentColor );

	const handleAccentChange = ( value?: string, index?: number ) => {
		setAttributes( {
			accentColor: resolveAccentSlug(
				paletteColors,
				value,
				index,
				accentColor
			),
		} );
	};

	return createElement(
		InspectorControls,
		null,
		createElement(
			PanelBody,
			{ title: __( 'Callout settings', 'wp-blocks-starter' ) },
			createElement(
				PanelRow,
				null,
				createElement( SelectControl, {
					// Opt in to the control styles WordPress makes the default:
					// without these the editor logs deprecation warnings, and
					// the old margin and 36px height go away in later releases.
					__nextHasNoMarginBottom: true,
					__next40pxDefaultSize: true,
					label: __( 'Icon', 'wp-blocks-starter' ),
					value: icon,
					options: ICON_OPTIONS,
					onChange: ( value: string ) =>
						setAttributes( { icon: value as typeof icon } ),
				} )
			)
		),
		createElement( PanelColorSettings, {
			title: __( 'Color', 'wp-blocks-starter' ),
			colorSettings: [
				{
					value: currentEntry?.color,
					onChange: handleAccentChange,
					label: __( 'Accent', 'wp-blocks-starter' ),
					colors: paletteColors,
					disableCustomColors: true,
					clearable: true,
				},
			],
		} )
	);
}
