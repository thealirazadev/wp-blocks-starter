import { focusFieldStart } from './focus';

describe( 'focusFieldStart', () => {
	it( 'does nothing when the field is not mounted', () => {
		const { ownerDocument } = document.body;
		const active = ownerDocument.activeElement;

		expect( () => focusFieldStart( null ) ).not.toThrow();
		expect( ownerDocument.activeElement ).toBe( active );
	} );

	it( 'collapses the caret to the start of a field that already has text', () => {
		const field = document.createElement( 'p' );
		field.tabIndex = 0;
		field.textContent = 'Existing body text';
		document.body.appendChild( field );

		// Start with the whole text selected, as after an earlier edit.
		const selection = field.ownerDocument.getSelection();
		const range = field.ownerDocument.createRange();
		range.selectNodeContents( field );
		selection?.removeAllRanges();
		selection?.addRange( range );

		focusFieldStart( field );

		expect( field.ownerDocument.activeElement ).toBe( field );
		expect( selection?.isCollapsed ).toBe( true );
		expect( selection?.anchorNode ).toBe( field );
		expect( selection?.anchorOffset ).toBe( 0 );

		field.remove();
	} );
} );
