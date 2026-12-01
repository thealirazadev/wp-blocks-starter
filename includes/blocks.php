<?php
/**
 * Block registration.
 *
 * @package WPBlocksStarter
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Log a build failure and schedule one admin notice.
 *
 * @param string $message Failure message.
 * @param array  $context Failure context.
 * @return void
 */
function wpbs_report_build_failure( $message, array $context = array() ) {
	static $notice_scheduled = false;

	wpbs_log( 'ERROR', $message, $context );

	if ( $notice_scheduled ) {
		return;
	}

	add_action( 'admin_notices', 'wpbs_missing_build_notice' );
	$notice_scheduled = true;
}

/**
 * Register the plugin's compiled blocks from `build/`.
 *
 * @return void
 */
function wpbs_register_blocks() {
	wpbs_register_blocks_from( WPBS_PLUGIN_DIR . 'build' );
}

/**
 * Load the block metadata manifest written by `wp-scripts build-blocks-manifest`.
 *
 * The manifest maps each block directory name under the build directory to
 * that block's parsed `block.json`. It only exists after a production build;
 * `npm start` cleans the build directory, so watch mode always falls back to
 * scanning `block.json` files.
 *
 * @param string $manifest_file Absolute path to `blocks-manifest.php`.
 * @return array<string, array>|null Manifest keyed by block directory name, or null when it is missing or unusable.
 */
function wpbs_load_blocks_manifest( $manifest_file ) {
	if ( ! is_file( $manifest_file ) || ! is_readable( $manifest_file ) ) {
		return null;
	}

	try {
		$manifest = require $manifest_file;
	} catch ( Throwable $exception ) {
		wpbs_log(
			'WARNING',
			'Compiled blocks manifest could not be loaded; scanning block.json files instead.',
			array(
				'manifest' => $manifest_file,
				'message'  => $exception->getMessage(),
			)
		);
		return null;
	}

	if ( ! is_array( $manifest ) || empty( $manifest ) ) {
		wpbs_log(
			'WARNING',
			'Compiled blocks manifest is empty or malformed; scanning block.json files instead.',
			array( 'manifest' => $manifest_file )
		);
		return null;
	}

	return $manifest;
}

/**
 * List the compiled block directories to register.
 *
 * Uses the blocks manifest when a production build wrote one, otherwise
 * scans for `block.json` files one level below the build directory.
 * Manifest keys must be plain directory names, so a tampered or hand-edited
 * manifest cannot point registration outside the build directory.
 *
 * @param string     $build_dir Absolute path to the build directory, without a trailing slash.
 * @param array|null $manifest  Loaded manifest, or null to scan the build directory.
 * @return string[]|null Absolute block directory paths, or null when none could be resolved.
 */
function wpbs_get_block_directories( $build_dir, $manifest ) {
	if ( null !== $manifest ) {
		$block_dirs = array();

		foreach ( array_keys( $manifest ) as $block_dir_name ) {
			if ( ! is_string( $block_dir_name ) || 1 !== preg_match( '/^[A-Za-z0-9_-]+$/', $block_dir_name ) ) {
				wpbs_report_build_failure(
					'Compiled blocks manifest contains an invalid block directory.',
					array( 'directory' => (string) $block_dir_name )
				);
				continue;
			}

			$block_dirs[] = $build_dir . '/' . $block_dir_name;
		}

		return $block_dirs;
	}

	$manifest_pattern = $build_dir . '/*/block.json';
	$manifest_paths   = glob( $manifest_pattern );

	if ( false === $manifest_paths ) {
		wpbs_report_build_failure(
			'Compiled block manifest scan failed.',
			array( 'pattern' => $manifest_pattern )
		);
		return null;
	}

	if ( empty( $manifest_paths ) ) {
		wpbs_report_build_failure(
			'No compiled block manifests were found.',
			array( 'pattern' => $manifest_pattern )
		);
		return null;
	}

	return array_map( 'dirname', $manifest_paths );
}

/**
 * Register every compiled block found in a build directory.
 *
 * When `build/blocks-manifest.php` exists and WordPress 6.7+ is running, the
 * manifest is registered as a block metadata collection first, so
 * `register_block_type()` reads each block's metadata from that one
 * opcache-friendly PHP array instead of reading and decoding every
 * `block.json` on each request. Blocks are still registered one by one so a
 * failure in one block is reported without hiding the others.
 *
 * @param string $build_dir Absolute path to the build directory, without a trailing slash.
 * @return void
 */
function wpbs_register_blocks_from( $build_dir ) {
	if ( ! is_dir( $build_dir ) || ! is_readable( $build_dir ) ) {
		wpbs_report_build_failure(
			'Compiled build directory is unavailable.',
			array( 'directory' => $build_dir )
		);
		return;
	}

	if ( ! function_exists( 'register_block_type' ) ) {
		wpbs_report_build_failure( 'WordPress block registration is unavailable.' );
		return;
	}

	$manifest_file = $build_dir . '/blocks-manifest.php';
	$manifest      = wpbs_load_blocks_manifest( $manifest_file );

	if ( null !== $manifest && function_exists( 'wp_register_block_metadata_collection' ) ) {
		wp_register_block_metadata_collection( $build_dir, $manifest_file );
	}

	$block_dirs = wpbs_get_block_directories( $build_dir, $manifest );

	if ( null === $block_dirs ) {
		return;
	}

	foreach ( $block_dirs as $block_dir ) {
		if ( ! is_dir( $block_dir ) || ! is_readable( $block_dir ) ) {
			wpbs_report_build_failure(
				'Compiled block directory is unavailable.',
				array( 'directory' => $block_dir )
			);
			continue;
		}

		$block_type = wpbs_register_block( $block_dir );

		if ( null !== $block_type && function_exists( 'wpbs_set_block_script_translations' ) ) {
			wpbs_set_block_script_translations( $block_type );
		}
	}
}

/**
 * Register one compiled block directory and report any failure.
 *
 * @param string $block_dir Absolute path to the compiled block directory.
 * @return WP_Block_Type|null Registered block type, or null on failure.
 */
function wpbs_register_block( $block_dir ) {
	try {
		$registered_block = register_block_type( $block_dir );
	} catch ( Throwable $exception ) {
		wpbs_report_build_failure(
			'Compiled block registration threw an exception.',
			array(
				'directory' => $block_dir,
				'message'   => $exception->getMessage(),
			)
		);
		return null;
	}

	if ( is_wp_error( $registered_block ) ) {
		wpbs_report_build_failure(
			'Compiled block registration returned an error.',
			array(
				'directory' => $block_dir,
				'code'      => $registered_block->get_error_code(),
				'message'   => $registered_block->get_error_message(),
			)
		);
		return null;
	}

	if ( false === $registered_block ) {
		wpbs_report_build_failure(
			'Compiled block registration failed.',
			array( 'directory' => $block_dir )
		);
		return null;
	}

	return $registered_block;
}

/**
 * Show the missing-build notice to plugin administrators.
 *
 * @return void
 */
function wpbs_missing_build_notice() {
	if ( ! current_user_can( 'activate_plugins' ) ) {
		return;
	}
	?>
	<div class="notice notice-warning"><p><?php esc_html_e( 'WP Blocks Starter: run `npm run build` to compile blocks', 'wp-blocks-starter' ); ?></p></div>
	<?php
}
