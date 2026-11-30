<?php
/**
 * Run every `*-test.php` file in this directory, each in its own PHP process.
 *
 * Usage: php tests/php/run.php
 *
 * @package WPBlocksStarter
 */

// phpcs:disable WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI output.

$wpbs_test_files = glob( __DIR__ . '/*-test.php' );

if ( empty( $wpbs_test_files ) ) {
	fwrite( STDERR, 'No PHP test files found.' . PHP_EOL ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fwrite -- CLI output.
	exit( 1 );
}

$wpbs_failed_files = array();

foreach ( $wpbs_test_files as $wpbs_test_file ) {
	echo '# ' . basename( $wpbs_test_file ) . PHP_EOL;

	$wpbs_exit_code = 0;
	passthru( escapeshellarg( PHP_BINARY ) . ' ' . escapeshellarg( $wpbs_test_file ), $wpbs_exit_code ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.system_calls_passthru -- Each test file needs a fresh PHP process.

	if ( 0 !== $wpbs_exit_code ) {
		$wpbs_failed_files[] = basename( $wpbs_test_file );
	}
}

if ( ! empty( $wpbs_failed_files ) ) {
	echo PHP_EOL . 'Failed: ' . implode( ', ', $wpbs_failed_files ) . PHP_EOL;
	exit( 1 );
}

echo PHP_EOL . 'All PHP tests passed.' . PHP_EOL;
