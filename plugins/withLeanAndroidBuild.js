/**
 * Keeps the Android build inside the memory of EAS's free build machine
 * (4 CPUs, ~15.6 GB RAM).
 *
 * Why: several native libraries (expo-modules-core, Reanimated, Worklets,
 * Skia, Screens) and the app's own C++ library compile at the same time, and
 * each one starts ~6 C++ compilers using 1-1.5 GB each. Next to the 4 GB
 * Gradle process and a separate Kotlin compiler process, the machine ran out
 * of memory and Linux killed Gradle: "Gradle build daemon disappeared
 * unexpectedly".
 *
 * What it changes (only in the generated android/ folder, at build time):
 *  1. gradle.properties: at most 2 Gradle tasks at once, and Kotlin compiles
 *     inside the Gradle process instead of starting a second big process.
 *  2. android/build.gradle: every native module gets a CMake "job pool": at
 *     most 2 C++ compiles at once per library, 3 for the app, 1 link step.
 *     So at most ~5 compilers run at the same time across the whole build.
 * The build is a bit slower; it no longer runs out of memory.
 */
const { withGradleProperties, withProjectBuildGradle } = require('expo/config-plugins');

const MAX_GRADLE_WORKERS = '2';
const LIBRARY_CPP_JOBS = 2;
const APP_CPP_JOBS = 3;
// Marks our block so running prebuild twice doesn't add it twice.
const MARKER = '// withLeanAndroidBuild: limit parallel C++ jobs';

/** Sets key=value in gradle.properties, replacing an existing entry. */
function setProperty(props, key, value) {
  const existing = props.find((p) => p.type === 'property' && p.key === key);
  if (existing) existing.value = value;
  else props.push({ type: 'property', key, value });
}

// Groovy, added to android/build.gradle. It registers a callback on every
// subproject that runs the moment the Android plugin is applied there, before
// that module's own android { } block, so the module's settings are added to
// ours rather than replaced (all our libraries append with `arguments(...)`).
const ROOT_BLOCK = `${MARKER} (see plugins/withLeanAndroidBuild.js)
subprojects { sub ->
  def limitCppJobs = { int jobs ->
    try {
      sub.android.defaultConfig.externalNativeBuild.cmake.arguments(
        "-DCMAKE_JOB_POOLS=compile=" + jobs + ";link=1",
        "-DCMAKE_JOB_POOL_COMPILE=compile",
        "-DCMAKE_JOB_POOL_LINK=link"
      )
    } catch (Exception e) {
      sub.logger.warn("withLeanAndroidBuild: could not limit C++ jobs for " + sub.path + ": " + e.message)
    }
  }
  sub.plugins.withId('com.android.library') { limitCppJobs(${LIBRARY_CPP_JOBS}) }
  sub.plugins.withId('com.android.application') { limitCppJobs(${APP_CPP_JOBS}) }
}

`;

module.exports = function withLeanAndroidBuild(config) {
  config = withGradleProperties(config, (cfg) => {
    setProperty(cfg.modResults, 'org.gradle.workers.max', MAX_GRADLE_WORKERS);
    setProperty(cfg.modResults, 'kotlin.compiler.execution.strategy', 'in-process');
    return cfg;
  });

  config = withProjectBuildGradle(config, (cfg) => {
    const gradle = cfg.modResults;
    if (gradle.language !== 'groovy') {
      throw new Error('withLeanAndroidBuild: expected a Groovy android/build.gradle');
    }
    if (gradle.contents.includes(MARKER)) return cfg;
    // Must come before these lines: applying them already loads the app and
    // some libraries, and those would then miss our callback.
    const anchor = 'apply plugin: "expo-root-project"';
    if (!gradle.contents.includes(anchor)) {
      throw new Error(`withLeanAndroidBuild: no '${anchor}' in android/build.gradle`);
    }
    gradle.contents = gradle.contents.replace(anchor, ROOT_BLOCK + anchor);
    return cfg;
  });

  return config;
};
