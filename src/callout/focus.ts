/**
 * Moves the caret to the start of a rich text field.
 *
 * Uses the element's own document and window because apiVersion 3 blocks are
 * edited inside the editor canvas iframe, not the admin page document.
 *
 * @param element The contenteditable element of the field, if mounted.
 */
export function focusFieldStart( element: HTMLElement | null ) {
	if ( ! element ) {
		return;
	}

	element.focus();

	const { ownerDocument } = element;
	const selection = ownerDocument.defaultView?.getSelection();

	if ( ! selection ) {
		return;
	}

	const range = ownerDocument.createRange();
	range.setStart( element, 0 );
	range.collapse( true );
	selection.removeAllRanges();
	selection.addRange( range );
}
