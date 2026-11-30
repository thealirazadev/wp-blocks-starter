<?php
/**
 * Internationalization setup.
 *
 * @package WPBlocksStarter
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Register the plugin translation path.
 *
 * @return void
 */
function wpbs_load_textdomain() {
	$plugin_relative_path = dirname(
		plugin_basename( WPBS_PLUGIN_DIR . 'wp-blocks-starter.php' )
	) . '/languages';

	try {
		$loaded = load_plugin_textdomain(
			'wp-blocks-starter',
			false,
			$plugin_relative_path
		);
	} catch ( Throwable $exception ) {
		wpbs_log(
			'ERROR',
			'Plugin text domain could not be loaded.',
			array( 'message' => $exception->getMessage() )
		);
		return;
	}

	if ( ! $loaded ) {
		wpbs_log(
			'WARNING',
			'Plugin text domain was not loaded.',
			array( 'path' => $plugin_relative_path )
		);
	}
}

/**
 * Point a block's scripts at the translations bundled in `languages/`.
 *
 * WordPress already calls wp_set_script_translations() for block.json
 * scripts that depend on wp-i18n, but without a path, so it only looks in
 * wp-content/languages/plugins. That leaves the JSON files shipped in this
 * plugin's `languages/` directory unused: PHP strings would be translated
 * through load_plugin_textdomain() while the editor UI stayed in English.
 * Passing the path keeps the global language directory as the fallback.
 *
 * Generate the JSON files with `wp i18n make-json languages --no-purge`
 * after compiling the .po files; their names carry an MD5 of the script's
 * path relative to the plugin (for example `build/callout/index.js`).
 *
 * @param WP_Block_Type $block_type Registered block type.
 * @return void
 */
function wpbs_set_block_script_translations( $block_type ) {
	if ( ! function_exists( 'wp_set_script_translations' ) || ! is_object( $block_type ) ) {
		return;
	}

	$handles = array();

	foreach ( array( 'editor_script_handles', 'script_handles', 'view_script_handles' ) as $property ) {
		if ( isset( $block_type->$property ) && is_array( $block_type->$property ) ) {
			$handles = array_merge( $handles, $block_type->$property );
		}
	}

	$handles = array_unique( $handles );

	foreach ( $handles as $handle ) {
		if ( ! is_string( $handle ) || '' === $handle ) {
			continue;
		}

		wp_set_script_translations( $handle, 'wp-blocks-starter', WPBS_PLUGIN_DIR . 'languages' );
	}
}
