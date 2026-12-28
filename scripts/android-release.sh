#!/bin/bash
set -euo pipefail
[[ "$(ip -o link show | awk -F': ' '{print $2}')" == lo ]]
export RELEASE_MAVEN="$PWD/.release-inputs/maven"
export GRADLE_USER_HOME="$PWD/.release-gradle"
echo "20f1b1176237254a6fc204d8434196fa11a4cfb387567519c61556e8710aed78  .release-inputs/gradle.zip" | sha256sum -c -
unzip -oq .release-inputs/gradle.zip -d "$GRADLE_USER_HOME"
bun run nitro-ui prepare
cd android
cp gradle/release-verification.xml gradle/verification-metadata.xml
"$GRADLE_USER_HOME/gradle-8.13/bin/gradle" --offline --no-daemon --no-build-cache \
  --dependency-verification strict -I offline.gradle -PunsignedRelease=true \
  -Pandroid.injected.version.code="$NUMBER" :app:assembleRelease :app:bundleRelease
cp app/build/outputs/bundle/release/app-release.aab ../unsigned/app.aab
cp app/build/outputs/apk/release/app-release-unsigned.apk ../unsigned/app.apk
