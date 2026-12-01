<?php
/**
 * Block registration and script translation tests (WordPress 6.7+ APIs).
 *
 * @package WPBlocksStarter
 */

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals -- Test-local variables.

require __DIR__ . '/bootstrap.php';

$bootstrap_actions = wpbs_test_calls( 'add_action' );

/**
 * Directories passed to register_block_type(), in call order.
 *
 * @return string[]
 */
function wpbs_test_registered_dirs() {
	return array_map(
		static function ( $args ) {
			return $args[0];
		},
		wpbs_test_calls( 'register_block_type' )
	);
}

/**
 * Whether the missing-build admin notice was scheduled.
 *
 * @return bool
 */
function wpbs_test_notice_scheduled() {
	foreach ( wpbs_test_calls( 'add_action' ) as $args ) {
		if ( 'admin_notices' === $args[0] && 'wpbs_missing_build_notice' === $args[1] ) {
			return true;
		}
	}

	return false;
}

wpbs_run_tests(
	array(
		'bootstrap hooks text domain and block registration on init' => static function () use ( $bootstrap_actions ) {
			wpbs_assert_same(
				array(
					array( 'init', 'wpbs_load_textdomain', 1 ),
					array( 'init', 'wpbs_register_blocks', 10 ),
				),
				$bootstrap_actions,
				'Bootstrap should register the init hooks.'
			);
		},

		'registers the manifest as a metadata collection and each listed block' => static function () {
			$build_dir = wpbs_test_make_build(
				array( 'callout', 'notice' ),
				array(
					'callout' => array( 'name' => 'wp-blocks-starter/callout' ),
					'notice'  => array( 'name' => 'wp-blocks-starter/notice' ),
				)
			);

			wpbs_register_blocks_from( $build_dir );

			wpbs_assert_same(
				array( array( $build_dir, $build_dir . '/blocks-manifest.php' ) ),
				wpbs_test_calls( 'wp_register_block_metadata_collection' ),
				'The manifest should be registered once as a metadata collection.'
			);
			wpbs_assert_same(
				array( $build_dir . '/callout', $build_dir . '/notice' ),
				wpbs_test_registered_dirs(),
				'Every block listed in the manifest should be registered.'
			);
			wpbs_assert( ! wpbs_test_notice_scheduled(), 'A clean build should not schedule the admin notice.' );
		},

		'only registers blocks listed in the manifest'    => static function () {
			$build_dir = wpbs_test_make_build(
				array( 'callout', 'stale' ),
				array( 'callout' => array( 'name' => 'wp-blocks-starter/callout' ) )
			);

			wpbs_register_blocks_from( $build_dir );

			wpbs_assert_same(
				array( $build_dir . '/callout' ),
				wpbs_test_registered_dirs(),
				'The manifest, not a directory scan, should decide what is registered.'
			);
		},

		'falls back to scanning block.json files without a manifest' => static function () {
			$build_dir = wpbs_test_make_build( array( 'beta', 'alpha' ) );

			wpbs_register_blocks_from( $build_dir );

			wpbs_assert_same(
				array(),
				wpbs_test_calls( 'wp_register_block_metadata_collection' ),
				'No collection should be registered without a manifest.'
			);
			wpbs_assert_same(
				array( $build_dir . '/alpha', $build_dir . '/beta' ),
				wpbs_test_registered_dirs(),
				'Every directory with a block.json should be registered.'
			);
		},

		'falls back to scanning when the manifest is malformed' => static function () {
			$build_dir = wpbs_test_make_build( array( 'callout' ), '<?php return "not an array";' );

			wpbs_register_blocks_from( $build_dir );

			wpbs_assert_same( array(), wpbs_test_calls( 'wp_register_block_metadata_collection' ), 'A malformed manifest must not be registered.' );
			wpbs_assert_same( array( $build_dir . '/callout' ), wpbs_test_registered_dirs(), 'Blocks should still register from block.json.' );
			wpbs_assert( wpbs_test_logged( 'empty or malformed' ), 'The malformed manifest should be logged.' );
		},

		'falls back to scanning when the manifest throws' => static function () {
			$build_dir = wpbs_test_make_build( array( 'callout' ), '<?php throw new RuntimeException( "broken" );' );

			wpbs_register_blocks_from( $build_dir );

			wpbs_assert_same( array( $build_dir . '/callout' ), wpbs_test_registered_dirs(), 'Blocks should still register from block.json.' );
			wpbs_assert( wpbs_test_logged( 'could not be loaded' ), 'The manifest error should be logged.' );
		},

		'rejects manifest keys that are not plain directory names' => static function () {
			$build_dir = wpbs_test_make_build(
				array( 'callout' ),
				array(
					'../../evil' => array( 'name' => 'evil/block' ),
					'callout'    => array( 'name' => 'wp-blocks-starter/callout' ),
					'a/b'        => array( 'name' => 'nested/block' ),
				)
			);

			wpbs_register_blocks_from( $build_dir );

			wpbs_assert_same(
				array( $build_dir . '/callout' ),
				wpbs_test_registered_dirs(),
				'Only plain directory names inside the build directory may be registered.'
			);
			wpbs_assert( wpbs_test_logged( 'invalid block directory' ), 'Rejected manifest keys should be logged.' );
		},

		'reports a manifest entry whose directory is missing and keeps going' => static function () {
			$build_dir = wpbs_test_make_build(
				array( 'callout' ),
				array(
					'gone'    => array( 'name' => 'wp-blocks-starter/gone' ),
					'callout' => array( 'name' => 'wp-blocks-starter/callout' ),
				)
			);

			wpbs_register_blocks_from( $build_dir );

			wpbs_assert_same( array( $build_dir . '/callout' ), wpbs_test_registered_dirs(), 'Existing blocks should still register.' );
			wpbs_assert( wpbs_test_logged( 'Compiled block directory is unavailable' ), 'The missing directory should be logged.' );
		},

		'reports a missing build directory without registering anything' => static function () {
			wpbs_register_blocks_from( sys_get_temp_dir() . '/wpbs-test-missing-' . bin2hex( random_bytes( 6 ) ) );

			wpbs_assert_same( array(), wpbs_test_registered_dirs(), 'Nothing should be registered.' );
			wpbs_assert( wpbs_test_logged( 'Compiled build directory is unavailable' ), 'The missing build should be logged.' );
		},

		'reports registration errors and exceptions per block' => static function () {
			$build_dir = wpbs_test_make_build( array( 'broken', 'callout', 'throws' ) );

			$GLOBALS['wpbs_test_register_results'][ $build_dir . '/broken' ] = new WP_Error( 'block_invalid', 'Bad block.' );
			$GLOBALS['wpbs_test_register_results'][ $build_dir . '/throws' ] = new RuntimeException( 'Boom.' );

			wpbs_register_blocks_from( $build_dir );

			wpbs_assert_same( 3, count( wpbs_test_registered_dirs() ), 'Every block should be attempted.' );
			wpbs_assert( wpbs_test_logged( 'returned an error' ), 'The WP_Error should be logged.' );
			wpbs_assert( wpbs_test_logged( 'threw an exception' ), 'The exception should be logged.' );
			wpbs_assert_same(
				array( array( 'wp-blocks-starter-callout-editor-script', 'wp-blocks-starter', WPBS_PLUGIN_DIR . 'languages' ) ),
				wpbs_test_calls( 'wp_set_script_translations' ),
				'Only the block that registered should get script translations.'
			);
		},

		'points registered block scripts at the bundled languages directory' => static function () {
			$block_type                        = new WP_Block_Type( 'wp-blocks-starter/example' );
			$block_type->editor_script_handles = array( 'example-editor', 'shared' );
			$block_type->script_handles        = array( 'shared' );
			$block_type->view_script_handles   = array( 'example-view', '' );

			wpbs_set_block_script_translations( $block_type );

			$languages_dir = WPBS_PLUGIN_DIR . 'languages';

			wpbs_assert_same(
				array(
					array( 'example-editor', 'wp-blocks-starter', $languages_dir ),
					array( 'shared', 'wp-blocks-starter', $languages_dir ),
					array( 'example-view', 'wp-blocks-starter', $languages_dir ),
				),
				wpbs_test_calls( 'wp_set_script_translations' ),
				'Each distinct script handle should be pointed at languages/ once.'
			);
		},

		'registers the compiled callout block from the real build output' => static function () {
			$build_dir = WPBS_PLUGIN_DIR . 'build';

			if ( ! is_dir( $build_dir ) ) {
				echo '     (skipped: run `npm run build` first)' . PHP_EOL; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI output.
				return;
			}

			wpbs_register_blocks();

			wpbs_assert(
				in_array( $build_dir . '/callout', wpbs_test_registered_dirs(), true ),
				'The callout block should be registered from build/.'
			);

			if ( is_file( $build_dir . '/blocks-manifest.php' ) ) {
				$manifest = require $build_dir . '/blocks-manifest.php';

				wpbs_assert_same( 'wp-blocks-starter/callout', $manifest['callout']['name'] ?? null, 'The generated manifest should describe the callout block.' );
				wpbs_assert_same( 1, count( wpbs_test_calls( 'wp_register_block_metadata_collection' ) ), 'The generated manifest should be registered.' );
			}
		},
	)
);
