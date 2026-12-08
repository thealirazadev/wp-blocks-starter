declare const describe: typeof import('@jest/globals').describe;
declare const expect: typeof import('@jest/globals').expect;
declare const it: typeof import('@jest/globals').it;
declare const jest: typeof import('@jest/globals').jest;
declare const beforeAll: typeof import('@jest/globals').beforeAll;
declare const afterAll: typeof import('@jest/globals').afterAll;

declare module '@wordpress/block-editor' {
	export interface ThemeColor {
		color: string;
		name: string;
		slug: string;
	}

	export interface RichTextProps {
		allowedFormats?: string[];
		className?: string;
		/** Block attribute key the field edits; ties the caret selection to it. */
		identifier?: string;
		onChange?: ( value: string ) => void;
		placeholder?: string;
		tagName?: string;
		value?: string;
		/** Called instead of inserting a line break when Enter is pressed at the end. */
		__unstableOnSplitAtEnd?: () => void;
	}

	export interface RichTextContentProps {
		className?: string;
		tagName: string;
		value?: string;
	}

	export const BlockControls: import('react').ComponentType< {
		children?: import('react').ReactNode;
	} >;
	export const HeadingLevelDropdown: import('react').ComponentType< {
		onChange: ( value: number | undefined ) => void;
		options?: number[];
		value: number;
	} >;
	export const InspectorControls: import('react').ComponentType< {
		children?: import('react').ReactNode;
	} >;
	export const PanelColorSettings: import('react').ComponentType< {
		colorSettings: Array< {
			label: string;
			onChange: ( value: string | undefined, index?: number ) => void;
			value?: string;
			colors?: ThemeColor[];
			disableCustomColors?: boolean;
			clearable?: boolean;
		} >;
		colors?: ThemeColor[];
		disableCustomColors?: boolean;
		title: string;
	} >;
	export const RichText: import('react').ComponentType<
		RichTextProps & import('react').RefAttributes< HTMLElement >
	> & {
		Content: import('react').ComponentType< RichTextContentProps >;
	};

	export function useBlockProps(
		props?: Record< string, unknown >
	): Record< string, unknown >;

	export namespace useBlockProps {
		function save(
			props?: Record< string, unknown >
		): Record< string, unknown >;
	}

	export function useSettings( ...paths: string[] ): unknown[];
}

declare module '@wordpress/blocks' {
	export interface BlockInstance {
		name: string;
		isValid: boolean;
		attributes: Record< string, unknown >;
		innerBlocks: BlockInstance[];
	}

	export function registerBlockType(
		name: string,
		settings: Record< string, unknown >
	): unknown;
	export function unregisterBlockType( name: string ): unknown;
	export function getBlockDefaultClassName( blockName: string ): string;
	export function createBlock(
		name: string,
		attributes?: Record< string, unknown >
	): BlockInstance;
	export function parse( content: string ): BlockInstance[];
	export function getSaveContent(
		blockTypeOrName: string | Record< string, unknown >,
		attributes: Record< string, unknown >,
		innerBlocks?: BlockInstance[]
	): string;
	export function serialize(
		blocks: BlockInstance | BlockInstance[]
	): string;
}

declare module '@wordpress/hooks' {
	export function addFilter(
		hookName: string,
		namespace: string,
		callback: ( ...args: any[] ) => unknown,
		priority?: number
	): void;
	export function removeFilter( hookName: string, namespace: string ): number;
}
