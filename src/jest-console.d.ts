// Types for the console matchers that @wordpress/jest-console registers in
// the wp-scripts Jest preset. Its bundled declarations extend the legacy
// global `jest.Matchers`, but the tests import `expect` from @jest/globals,
// whose matchers come from the `expect` package.
import 'expect';

declare module 'expect' {
	interface Matchers< R extends void | Promise< void >, T = unknown > {
		toHaveErrored(): R;
		toHaveInformed(): R;
		toHaveLogged(): R;
		toHaveWarned(): R;
	}
}
