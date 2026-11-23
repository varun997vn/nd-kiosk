/**
 * `?debug=1` shows what only the people building the kiosk need: the book
 * page behind each fact and the description of each unfilled picture slot.
 * A visitor never sees either.
 */
export const debug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug');
