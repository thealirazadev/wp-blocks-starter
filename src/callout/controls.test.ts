import * as mockElement from '@wordpress/element';

import CalloutInspector from './controls';
import type { CalloutAttributes } from './types';

// Jest provides these globals at runtime; the shared type shim does not
// declare them yet.
declare const jest: typeof import('@jest/globals').jest;
declare const afterEach: typeof import('@jest/globals').afterEach;

type ControlProps = Record< string, unknown >;

const mockSelectProps: ControlProps[] = [];
const mockColorProps: ControlProps[] = [];

const mockPalette = [
	{ name: 'Primary', slug: 'primary', color: '#123456' },
	{ name: 'Accent One', slug: 'accent1', color: '#abcdef' },
];

// Containers render their children so the controls inside are reached; the
// controls themselves only record the props the inspector hands them. The
// mock factories run before this module's constants are initialized, so the
// pass-through is a function declaration, which is hoisted along with them.
function mockPassThrough( { children }: { children?: unknown } ) {
	return mockElement.createElement(
		mockElement.Fragment,
		null,
		children as never
	);
}

jest.mock( '@wordpress/block-editor', () => ( {
	InspectorControls: mockPassThrough,
	PanelColorSettings: ( props: ControlProps ) => {
		mockColorProps.push( props );
		return null;
	},
	useSettings: () => [ mockPalette ],
} ) );

jest.mock( '@wordpress/components', () => ( {
	PanelBody: mockPassThrough,
	PanelRow: mockPassThrough,
	SelectControl: ( props: ControlProps ) => {
		mockSelectProps.push( props );
		return null;
	},
} ) );

const attributes: CalloutAttributes = {
	heading: '',
	body: '',
	icon: 'info',
	accentColor: '',
	headingLevel: 2,
};

let cleanup: ( () => void ) | null = null;

afterEach( () => {
	cleanup?.();
	cleanup = null;
} );

function renderInspector( setAttributes = jest.fn() ) {
	mockSelectProps.length = 0;
	mockColorProps.length = 0;

	const container = document.createElement( 'div' );
	document.body.appendChild( container );
	const root = mockElement.createRoot( container );

	mockElement.flushSync( () => {
		root.render(
			mockElement.createElement( CalloutInspector, {
				attributes,
				setAttributes,
			} )
		);
	} );

	cleanup = () => {
		root.unmount();
		container.remove();
	};

	return setAttributes;
}

describe( 'Callout inspector controls', () => {
	it( 'opts the icon select in to the current control styles', () => {
		renderInspector();

		const select = mockSelectProps[ mockSelectProps.length - 1 ];

		expect( select.__nextHasNoMarginBottom ).toBe( true );
		expect( select.__next40pxDefaultSize ).toBe( true );
	} );

	it( 'stores the chosen icon', () => {
		const setAttributes = renderInspector();
		const select = mockSelectProps[ mockSelectProps.length - 1 ];

		( select.onChange as ( value: string ) => void )( 'warning' );

		expect( setAttributes ).toHaveBeenCalledWith( { icon: 'warning' } );
	} );

	it( 'offers only theme presets and stores the kebab-cased slug', () => {
		const setAttributes = renderInspector();
		const panel = mockColorProps[ mockColorProps.length - 1 ];
		const [ setting ] = panel.colorSettings as ControlProps[];

		expect( setting.colors ).toBe( mockPalette );
		expect( setting.disableCustomColors ).toBe( true );

		( setting.onChange as ( value?: string, index?: number ) => void )(
			'#abcdef',
			1
		);

		expect( setAttributes ).toHaveBeenCalledWith( {
			accentColor: 'accent-1',
		} );
	} );
} );
