<?php
/**
 * Minimal WordPress stand-ins for the plugin's PHP unit tests.
 *
 * The plugin's PHP layer is a thin wrapper around a handful of WordPress
 * functions, so instead of booting WordPress the tests define just those
 * functions, record how the plugin calls them, and load the real plugin file.
 * Each test file runs in its own PHP process (see run.php), so a test file can
 * leave a function undefined to simulate an older WordPress version.
 *
 * @package WPBlocksStarter
 */

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals -- Stand-ins must use WordPress core names.
// phpcs:disable Universal.Files.SeparateFunctionsFromOO.Mixed -- Small test double file.
// phpcs:disable Generic.Files.OneObjectStructurePerFile.MultipleFound -- Small test double file.
// phpcs:disable WordPress.WP.AlternativeFunctions -- Fixture setup runs outside WordPress.
// phpcs:disable WordPress.PHP.DevelopmentFunctions.error_log_var_export -- Fixtures and failure messages.
// phpcs:disable WordPress.Security.EscapeOutput.ExceptionNotEscaped -- CLI failure messages, never rendered as HTML.

define( 'ABSPATH', __DIR__ . '/' );
define( 'WP_DEBUG', true );

// wpbs_log() writes through error_log() when WP_DEBUG is on; send it to a
// file the tests can read back.
$GLOBALS['wpbs_test_log_file'] = tempnam( sys_get_temp_dir(), 'wpbs-log-' );
ini_set( 'error_log', $GLOBALS['wpbs_test_log_file'] ); // phpcs:ignore WordPress.PHP.IniSet.Risky -- Test process only.
register_shutdown_function( 'unlink', $GLOBALS['wpbs_test_log_file'] );

/**
 * Calls recorded by the stand-ins, keyed by function name.
 *
 * @var array<string, array<int, array>>
 */
$GLOBALS['wpbs_test_calls'] = array();

/**
 * Per-directory results for register_block_type(), keyed by block directory.
 * A Throwable is thrown, anything else is returned. Unlisted directories
 * register successfully.
 *
 * @var array<string, mixed>
 */
$GLOBALS['wpbs_test_register_results'] = array();

/**
 * Record a call to a stand-in.
 *
 * @param string $name Function name.
 * @param array  $args Arguments.
 * @return void
 */
function wpbs_test_record( $name, array $args ) {
	$GLOBALS['wpbs_test_calls'][ $name ][] = $args;
}

/**
 * Calls recorded for one stand-in.
 *
 * @param string $name Function name.
 * @return array<int, array>
 */
function wpbs_test_calls( $name ) {
	return $GLOBALS['wpbs_test_calls'][ $name ] ?? array();
}

/**
 * Forget every recorded call and configured result.
 *
 * @return void
 */
function wpbs_test_reset() {
	$GLOBALS['wpbs_test_calls']            = array();
	$GLOBALS['wpbs_test_register_results'] = array();
	file_put_contents( $GLOBALS['wpbs_test_log_file'], '' );
}

/**
 * Lines the plugin logged through wpbs_log() since the last reset.
 *
 * @return string[]
 */
function wpbs_test_log_lines() {
	$contents = (string) file_get_contents( $GLOBALS['wpbs_test_log_file'] );
	return array_values( array_filter( explode( "\n", $contents ) ) );
}

/**
 * Whether any logged line contains a string.
 *
 * @param string $needle Text to look for.
 * @return bool
 */
function wpbs_test_logged( $needle ) {
	foreach ( wpbs_test_log_lines() as $line ) {
		if ( str_contains( $line, $needle ) ) {
			return true;
		}
	}

	return false;
}

/**
 * Test double for WP_Error.
 */
class WP_Error {
	/**
	 * Error code.
	 *
	 * @var string
	 */
	private $code;

	/**
	 * Error message.
	 *
	 * @var string
	 */
	private $message;

	/**
	 * Constructor.
	 *
	 * @param string $code    Error code.
	 * @param string $message Error message.
	 */
	public function __construct( $code = '', $message = '' ) {
		$this->code    = $code;
		$this->message = $message;
	}

	/**
	 * Error code.
	 *
	 * @return string
	 */
	public function get_error_code() {
		return $this->code;
	}

	/**
	 * Error message.
	 *
	 * @return string
	 */
	public function get_error_message() {
		return $this->message;
	}
}

/**
 * Test double for WP_Block_Type with the script handle lists WordPress fills
 * from block.json.
 */
class WP_Block_Type {
	/**
	 * Block name.
	 *
	 * @var string
	 */
	public $name;

	/**
	 * Editor script handles.
	 *
	 * @var string[]
	 */
	public $editor_script_handles = array();

	/**
	 * Editor and front-end script handles.
	 *
	 * @var string[]
	 */
	public $script_handles = array();

	/**
	 * Front-end script handles.
	 *
	 * @var string[]
	 */
	public $view_script_handles = array();

	/**
	 * Constructor.
	 *
	 * @param string $name Block name.
	 */
	public function __construct( $name ) {
		$this->name = $name;
	}
}

/**
 * Stand-in for plugin_dir_path().
 *
 * @param string $file Plugin file.
 * @return string
 */
function plugin_dir_path( $file ) {
	return rtrim( dirname( $file ), '/' ) . '/';
}

/**
 * Stand-in for plugin_dir_url().
 *
 * @param string $file Plugin file.
 * @return string
 */
function plugin_dir_url( $file ) {
	return 'https://example.test/wp-content/plugins/' . basename( dirname( $file ) ) . '/';
}

/**
 * Stand-in for plugin_basename().
 *
 * @param string $file Plugin file.
 * @return string
 */
function plugin_basename( $file ) {
	return basename( dirname( $file ) ) . '/' . basename( $file );
}

/**
 * Stand-in for add_action().
 *
 * @param string   $hook_name Hook name.
 * @param callable $callback  Callback.
 * @param int      $priority  Priority.
 * @return true
 */
function add_action( $hook_name, $callback, $priority = 10 ) {
	wpbs_test_record( __FUNCTION__, array( $hook_name, $callback, $priority ) );
	return true;
}

/**
 * Stand-in for wp_json_encode().
 *
 * @param mixed $data Data.
 * @return string|false
 */
function wp_json_encode( $data ) {
	return json_encode( $data );
}

/**
 * Stand-in for is_wp_error().
 *
 * @param mixed $thing Value to check.
 * @return bool
 */
function is_wp_error( $thing ) {
	return $thing instanceof WP_Error;
}

/**
 * Stand-in for register_block_type(). Reads the block name from block.json
 * when present, like the real function does without a metadata collection.
 *
 * @param string $block_dir Block directory.
 * @return WP_Block_Type|WP_Error|false
 * @throws Throwable When a test configures one for this directory.
 */
function register_block_type( $block_dir ) {
	wpbs_test_record( __FUNCTION__, array( $block_dir ) );

	if ( array_key_exists( $block_dir, $GLOBALS['wpbs_test_register_results'] ) ) {
		$result = $GLOBALS['wpbs_test_register_results'][ $block_dir ];

		if ( $result instanceof Throwable ) {
			throw $result;
		}

		return $result;
	}

	$block_type                        = new WP_Block_Type( 'wp-blocks-starter/' . basename( $block_dir ) );
	$block_type->editor_script_handles = array( 'wp-blocks-starter-' . basename( $block_dir ) . '-editor-script' );

	return $block_type;
}

/**
 * Stand-in for wp_set_script_translations().
 *
 * @param string $handle Script handle.
 * @param string $domain Text domain.
 * @param string $path   Translations directory.
 * @return bool
 */
function wp_set_script_translations( $handle, $domain = 'default', $path = '' ) {
	wpbs_test_record( __FUNCTION__, array( $handle, $domain, $path ) );
	return true;
}

/**
 * Stand-in for load_plugin_textdomain().
 *
 * @param string $domain   Text domain.
 * @param bool   $obsolete Unused.
 * @param string $path     Relative languages path.
 * @return bool
 */
function load_plugin_textdomain( $domain, $obsolete = false, $path = '' ) {
	wpbs_test_record( __FUNCTION__, array( $domain, $obsolete, $path ) );
	return true;
}

if ( ! defined( 'WPBS_TEST_WITHOUT_METADATA_COLLECTION' ) ) {
	/**
	 * Stand-in for wp_register_block_metadata_collection() (WordPress 6.7+).
	 *
	 * @param string $path     Base path of the collection.
	 * @param string $manifest Manifest file.
	 * @return bool
	 */
	function wp_register_block_metadata_collection( $path, $manifest ) {
		wpbs_test_record( __FUNCTION__, array( $path, $manifest ) );
		return true;
	}
}

/**
 * Create a throwaway build directory.
 *
 * @param string[]   $block_dirs Block directory names to create, each with a block.json.
 * @param mixed|null $manifest   Manifest value to export into blocks-manifest.php, raw PHP
 *                               source when a string, or null for no manifest.
 * @return string Build directory path without a trailing slash.
 */
function wpbs_test_make_build( array $block_dirs, $manifest = null ) {
	$fixture_root = sys_get_temp_dir() . '/wpbs-test-' . bin2hex( random_bytes( 6 ) );
	$build_dir    = $fixture_root . '/build';
	mkdir( $build_dir, 0777, true );
	register_shutdown_function( 'wpbs_test_remove_dir', $fixture_root );

	foreach ( $block_dirs as $block_dir_name ) {
		mkdir( $build_dir . '/' . $block_dir_name );
		file_put_contents(
			$build_dir . '/' . $block_dir_name . '/block.json',
			json_encode( array( 'name' => 'wp-blocks-starter/' . $block_dir_name ) )
		);
	}

	if ( is_string( $manifest ) ) {
		file_put_contents( $build_dir . '/blocks-manifest.php', $manifest );
	} elseif ( null !== $manifest ) {
		file_put_contents( $build_dir . '/blocks-manifest.php', '<?php return ' . var_export( $manifest, true ) . ';' );
	}

	return $build_dir;
}

/**
 * Recursively delete a fixture directory created by wpbs_test_make_build().
 *
 * @param string $dir Directory to delete.
 * @return void
 */
function wpbs_test_remove_dir( $dir ) {
	if ( ! is_dir( $dir ) || ! str_starts_with( $dir, sys_get_temp_dir() . '/wpbs-test-' ) ) {
		return;
	}

	$entries = new RecursiveIteratorIterator(
		new RecursiveDirectoryIterator( $dir, FilesystemIterator::SKIP_DOTS ),
		RecursiveIteratorIterator::CHILD_FIRST
	);

	foreach ( $entries as $entry ) {
		if ( $entry->isDir() ) {
			rmdir( $entry->getPathname() );
		} else {
			unlink( $entry->getPathname() );
		}
	}

	rmdir( $dir );
}

/**
 * Assert that a condition holds.
 *
 * @param bool   $condition Condition.
 * @param string $message   Failure message.
 * @return void
 * @throws RuntimeException When the condition is false.
 */
function wpbs_assert( $condition, $message ) {
	if ( true !== $condition ) {
		throw new RuntimeException( $message );
	}
}

/**
 * Assert that two values are identical.
 *
 * @param mixed  $expected Expected value.
 * @param mixed  $actual   Actual value.
 * @param string $message  Failure message.
 * @return void
 */
function wpbs_assert_same( $expected, $actual, $message ) {
	wpbs_assert(
		$expected === $actual,
		$message . "\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true )
	);
}

/**
 * Run named test callbacks and exit non-zero if any failed.
 *
 * @param array<string, callable> $tests Tests keyed by name.
 * @return void
 */
function wpbs_run_tests( array $tests ) {
	$failures = 0;

	foreach ( $tests as $name => $test ) {
		wpbs_test_reset();

		try {
			$test();
			echo 'ok   ' . $name . PHP_EOL; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI output.
		} catch ( Throwable $failure ) {
			++$failures;
			echo 'FAIL ' . $name . PHP_EOL . '  ' . $failure->getMessage() . PHP_EOL; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI output.
		}
	}

	exit( $failures > 0 ? 1 : 0 );
}

require dirname( __DIR__, 2 ) . '/wp-blocks-starter.php';
