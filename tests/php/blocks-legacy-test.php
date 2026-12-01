<?php
/**
 * Block registration on WordPress 6.6, which has no metadata collection API.
 *
 * @package WPBlocksStarter
 */

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals -- Test-local constant.

define( 'WPBS_TEST_WITHOUT_METADATA_COLLECTION', true );

require __DIR__ . '/bootstrap.php';

wpbs_run_tests(
	array(
		'registers blocks listed in the manifest without the collection API' => static function () {
			wpbs_assert( ! function_exists( 'wp_register_block_metadata_collection' ), 'This file simulates WordPress 6.6.' );

			$build_dir = wpbs_test_make_build(
				array( 'callout' ),
				array( 'callout' => array( 'name' => 'wp-blocks-starter/callout' ) )
			);

			wpbs_register_blocks_from( $build_dir );

			wpbs_assert_same(
				array( array( $build_dir . '/callout' ) ),
				wpbs_test_calls( 'register_block_type' ),
				'The block should register straight from its block.json.'
			);
		},
	)
);
