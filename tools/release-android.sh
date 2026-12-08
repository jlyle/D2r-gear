#!/usr/bin/env bash
# release-android.sh — refresh the Perfect Roll Android app from this repo and build a release bundle.
#
#   tools/release-android.sh /path/to/android-project [--no-pull] [--no-build] [--dry-run]
#
# What it does:
#   1. git pull this repo (main, fast-forward only)
#   2. copy the web files (html, js, css) into the Android project's web folder
#   3. bump versionCode by one and set versionName to APP_VERSION from data.js
#   4. build a release app bundle (.aab) and copy it to ~/Downloads/perfect-roll-<version>.aab
#
# It works out the project type on its own:
#   Capacitor — capacitor.config.{json,ts,js} at the top (web folder = its webDir, then `npx cap sync android`)
#   Cordova   — config.xml + www/  (version set in config.xml, built with the cordova CLI)
#   Plain     — an app/src/main/assets folder holding index.html
#
# Upload the .aab in Play Console: Test and release → Testing → Closed testing → Create new release.

set -euo pipefail

die()  { printf '\e[31mError:\e[0m %s\n' "$*" >&2; exit 1; }
info() { printf '\e[36m==>\e[0m %s\n' "$*"; }
warn() { printf '\e[33mWarning:\e[0m %s\n' "$*" >&2; }

usage() { sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

ANDROID_DIR="" PULL=1 BUILD=1 DRY=0
while (($#)); do
  case "$1" in
    --no-pull)  PULL=0 ;;
    --no-build) BUILD=0 ;;
    --dry-run)  DRY=1; PULL=0 ;;
    -h|--help)  usage 0 ;;
    -*)         die "Unknown option: $1 (try --help)" ;;
    *)          [[ -z $ANDROID_DIR ]] || die "Only one Android project path, please."; ANDROID_DIR=$1 ;;
  esac
  shift
done
[[ -n $ANDROID_DIR ]] || usage 1
ANDROID_DIR=$(cd "$ANDROID_DIR" 2>/dev/null && pwd) || die "No such folder: $ANDROID_DIR"
WEB_DIR=$(cd "$(dirname "$0")/.." && pwd)
[[ -f $WEB_DIR/index.html && -f $WEB_DIR/data.js ]] || die "Can't find the web app next to this script ($WEB_DIR)."

run() { if ((DRY)); then printf '   [dry-run] %s\n' "$*"; else "$@"; fi; }

# ---------- 1. pull ----------
if ((PULL)); then
  info "Pulling the latest web app in $WEB_DIR"
  branch=$(git -C "$WEB_DIR" rev-parse --abbrev-ref HEAD)
  [[ $branch == main ]] || die "The web repo is on '$branch'. Switch to main first: git -C '$WEB_DIR' switch main"
  [[ -z $(git -C "$WEB_DIR" status --porcelain --untracked-files=no) ]] || die "The web repo has uncommitted changes. Commit or stash them first."
  run git -C "$WEB_DIR" pull --ff-only
fi

VERSION=$(sed -n 's/^const APP_VERSION = "\([^"]*\)".*/\1/p' "$WEB_DIR/data.js" | head -n1)
[[ -n $VERSION ]] || die "Couldn't read APP_VERSION from data.js."
info "App version: $VERSION"

# ---------- 2. work out the project type ----------
KIND="" TARGET="" GRADLE_DIR=""
cap_cfg=$(ls "$ANDROID_DIR"/capacitor.config.{json,ts,js} 2>/dev/null | head -n1 || true)
if [[ -n $cap_cfg ]]; then
  KIND=capacitor
  webdir=$(grep -oE "webDir[\"']?[[:space:]]*:[[:space:]]*[\"'][^\"']+" "$cap_cfg" | sed -E "s/.*[\"']//" | head -n1)
  TARGET=$ANDROID_DIR/${webdir:-www}
  GRADLE_DIR=$ANDROID_DIR/android
elif [[ -f $ANDROID_DIR/config.xml && -d $ANDROID_DIR/www ]]; then
  KIND=cordova
  TARGET=$ANDROID_DIR/www
  GRADLE_DIR=$ANDROID_DIR/platforms/android
else
  idx=$(find "$ANDROID_DIR" -path '*/src/main/assets/*' -name index.html -not -path '*/build/*' 2>/dev/null | head -n1 || true)
  [[ -n $idx ]] || die "Couldn't tell what kind of Android project this is (no capacitor.config, no Cordova config.xml + www, no assets/index.html)."
  KIND=plain
  TARGET=$(dirname "$idx")
  GRADLE_DIR=$ANDROID_DIR
fi
info "Project type: $KIND"
info "Web files go to: $TARGET"

# ---------- 3. copy the web files ----------
mapfile -t FILES < <(cd "$WEB_DIR" && ls -1 ./*.html ./*.js ./*.css 2>/dev/null | sed 's|^\./||')
((${#FILES[@]})) || die "No web files found in $WEB_DIR."
run mkdir -p "$TARGET"
for f in "${FILES[@]}"; do run cp -f "$WEB_DIR/$f" "$TARGET/$f"; done
info "Copied ${#FILES[@]} files: ${FILES[*]}"

# ---------- 4. version bump ----------
if [[ $KIND == cordova ]]; then
  cfg=$ANDROID_DIR/config.xml
  old_code=$(grep -oE 'android-versionCode="[0-9]+"' "$cfg" | grep -oE '[0-9]+' || true)
  run sed -i -E "0,/<widget /s/(<widget [^>]*version=\")[^\"]*/\1$VERSION/" "$cfg"
  if [[ -n $old_code ]]; then
    run sed -i -E "s/android-versionCode=\"[0-9]+\"/android-versionCode=\"$((old_code + 1))\"/" "$cfg"
    info "config.xml: version $VERSION, versionCode $old_code → $((old_code + 1))"
  else
    warn "config.xml has no android-versionCode; Cordova will work one out from the version. Make sure it's higher than the last upload."
  fi
else
  gradle=$(ls "$GRADLE_DIR"/app/build.gradle.kts "$GRADLE_DIR"/app/build.gradle 2>/dev/null | head -n1 || true)
  [[ -n $gradle ]] || die "No app/build.gradle(.kts) under $GRADLE_DIR."
  old_code=$(grep -oE 'versionCode[[:space:]=]+[0-9]+' "$gradle" | grep -oE '[0-9]+$' | head -n1 || true)
  [[ -n $old_code ]] || die "No versionCode in $gradle."
  new_code=$((old_code + 1))
  ((DRY)) || cp "$gradle" "$gradle.bak"
  run sed -i -E "s/(versionCode[[:space:]=]+)[0-9]+/\1$new_code/" "$gradle"
  run sed -i -E "s/(versionName[[:space:]=]+)\"[^\"]*\"/\1\"$VERSION\"/" "$gradle"
  info "$(basename "$gradle"): versionCode $old_code → $new_code, versionName $VERSION (backup: $(basename "$gradle").bak)"
  grep -q 'signingConfig' "$gradle" || warn "No signingConfig in $(basename "$gradle"). The bundle will be unsigned; sign it in Android Studio (Build → Generate Signed App Bundle) before uploading."
fi

# ---------- 5. build ----------
if [[ $KIND == capacitor ]]; then
  info "Syncing Capacitor"
  (cd "$ANDROID_DIR" && run npx cap sync android)
fi
((BUILD)) || { info "Skipping the build (--no-build). Done."; exit 0; }
((DRY)) && { info "Dry run finished; nothing was changed."; exit 0; }

if [[ $KIND == cordova ]]; then
  info "Building with Cordova"
  (cd "$ANDROID_DIR" && run npx cordova build android --release -- --packageType=bundle)
  aab=$(ls -t "$GRADLE_DIR"/app/build/outputs/bundle/release/*.aab 2>/dev/null | head -n1 || true)
else
  [[ -x $GRADLE_DIR/gradlew ]] || die "No gradlew in $GRADLE_DIR."
  info "Building the release bundle (this takes a minute or two)"
  (cd "$GRADLE_DIR" && run ./gradlew --quiet bundleRelease)
  aab=$(ls -t "$GRADLE_DIR"/app/build/outputs/bundle/release/*.aab 2>/dev/null | head -n1 || true)
fi
[[ -n $aab ]] || die "Build finished but no .aab was found."

out=$HOME/Downloads/perfect-roll-$VERSION.aab
mkdir -p "$HOME/Downloads"
cp -f "$aab" "$out"
info "Ready to upload: $out"
echo "   Play Console → Test and release → Testing → Closed testing → Create new release"
