plugins {
  id("com.android.application")
  id("org.jetbrains.kotlin.android")
  id("com.margelo.nitroui")
}

android {
  namespace = "com.lucaswilliameufrasio.puca"
  compileSdk = 36
  ndkVersion = "29.0.14206865"
  defaultConfig {
    applicationId = "com.lucaswilliameufrasio.puca"
    minSdk = 26
    targetSdk = 36
    // mobile-release sends the build number, and Gradle doesn't apply it here by itself.
    versionCode = providers.gradleProperty("android.injected.version.code").map { it.toInt() }.getOrElse(1)
    versionName = "1.0.0"
  }
  signingConfigs {
    getByName("debug") {
      storeFile = file("debug.keystore")
      storePassword = "android"
      keyAlias = "androiddebugkey"
      keyPassword = "android"
    }
  }
  buildTypes {
    getByName("debug") {
      signingConfig = signingConfigs.getByName("debug")
    }
    getByName("release") {
      isMinifyEnabled = true
      isShrinkResources = true
      proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
      // The isolated workflow signs on a fresh runner after Gradle exits.
      if (providers.gradleProperty("unsignedRelease").orNull != "true") {
        signingConfig = signingConfigs.getByName("debug")
      }
    }
  }
}

dependencies {
  val runtime = project(":runtime")
  implementation(runtime)
}
