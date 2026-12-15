#!/usr/bin/env bash
# build-perfect-roll.sh - set up a new machine and build a Perfect Roll release for Google Play.
#
# On a new machine (no git needed):
#   curl -fsSL https://raw.githubusercontent.com/jlyle/D2r-gear/main/tools/build-perfect-roll.sh -o /tmp/b.sh && bash /tmp/b.sh 1.7.7
# Or from a clone:   bash ~/git/D2r-gear/tools/build-perfect-roll.sh [version]
# Default version: 1.7.6
#
# What it does:
#   1. Installs git and the GitHub CLI (gh) if missing (Fedora/RHEL dnf, or Debian/Ubuntu apt)
#   2. Signs you in to GitHub (gh) and sets up an SSH key for git if you don't have one
#   3. Sets your git name/email
#   4. Clones jlyle/D2r-gear and jlyle/gear-ledger-android into ~/git (or updates them)
#   5. Checks the website is at the version, and offers to fix the author of the latest commit
#      if it isn't you
#   6. Sets the Android app's version, pushes, runs the "Sync from website" build on GitHub
#   7. Waits for it and downloads the .aab into ~/Downloads/pr-<version>
# Then you upload the .aab in Play Console (Closed testing -> Alpha), as usual.
#
# Safe to run again: steps that are already done are skipped.

set -euo pipefail

VERSION="${1:-1.7.6}"
GIT_DIR="$HOME/git"
WEB_REPO="jlyle/D2r-gear"
APP_REPO="jlyle/gear-ledger-android"
WORKFLOW="Sync from website"
OUT="$HOME/Downloads/pr-$VERSION"
MY_NAME="Jim Lyle"

say()  { printf '\n\033[1;33m== %s\033[0m\n' "$*"; }
ok()   { printf '   \033[32m✓\033[0m %s\n' "$*"; }
die()  { printf '\n\033[31mError: %s\033[0m\n' "$*" >&2; exit 1; }
ask()  { local a; read -r -p "   $1 [y/N] " a; [[ "$a" =~ ^[Yy] ]]; }

[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "version must look like 1.7.6 (got '$VERSION')"

# ---------------------------------------------------------------- 1. tools
say "1. Tools"
need=()
command -v git >/dev/null || need+=(git)
command -v gh  >/dev/null || need+=(gh)
command -v ssh-keygen >/dev/null || need+=(openssh)
if ((${#need[@]})); then
  if command -v dnf >/dev/null; then
    pkgs=("${need[@]/openssh/openssh-clients}")
    sudo dnf install -y "${pkgs[@]}"
  elif command -v apt-get >/dev/null; then
    pkgs=("${need[@]/openssh/openssh-client}")
    sudo apt-get update
    sudo apt-get install -y "${pkgs[@]}"
  else
    die "please install: ${need[*]}"
  fi
fi
ok "git $(git --version | awk '{print $3}'), gh $(gh --version | sed -n 1p | awk '{print $3}')"

# ---------------------------------------------------------------- 2. GitHub sign-in + SSH key
say "2. GitHub sign-in"
if ! gh auth status >/dev/null 2>&1; then
  echo "   A browser window will open. Sign in as jlyle and approve."
  gh auth login --hostname github.com --git-protocol ssh --web --scopes "admin:public_key,workflow"
fi
ok "gh signed in as $(gh api user -q .login)"

KEY="$HOME/.ssh/id_ed25519"
if [[ ! -f "$KEY" ]]; then
  echo "   No SSH key found - making one for this machine."
  mkdir -p "$HOME/.ssh" && chmod 700 "$HOME/.ssh"
  ssh-keygen -t ed25519 -N "" -f "$KEY" -C "$(whoami)@$(hostname)"
fi
ssh_who() { { ssh -o StrictHostKeyChecking=accept-new -T git@github.com 2>&1 || true; } | sed -n 's/^Hi \([^!]*\)!.*/\1/p'; }  # GitHub's ssh -T always exits 1
who="$(ssh_who)"   # may ask for your key's passphrase
if [[ -z "$who" ]]; then
  echo "   Adding this machine's SSH key to your GitHub account."
  out="$(gh ssh-key add "$KEY.pub" --title "$(hostname) $(date +%F)" 2>&1)" || {
    if grep -q "already in use" <<<"$out"; then
      echo "   That key is already on GitHub."
    else
      echo "$out"; echo "   gh needs permission to add keys - approve in the browser:"
      gh auth refresh -h github.com -s admin:public_key
      gh ssh-key add "$KEY.pub" --title "$(hostname) $(date +%F)"
    fi
  }
  sleep 2; who="$(ssh_who)"
fi
[[ -n "$who" ]] || die "SSH to GitHub fails - run: ssh -vT git@github.com"
[[ "$who" == "jlyle" ]] || die "this SSH key signs in to GitHub as '$who', not jlyle - remove it from that account or use another key"
ok "SSH to GitHub works (as $who)"

# ---------------------------------------------------------------- 3. git identity
say "3. Git name and email"
[[ "$(git config --global user.name || true)" == "$MY_NAME" ]] || git config --global user.name "$MY_NAME"
if [[ -z "$(git config --global user.email || true)" ]]; then
  read -r -p "   Email for your commits: " em
  [[ -n "$em" ]] || die "an email is needed for commits"
  git config --global user.email "$em"
fi
git config --global pull.rebase false
ok "commits will be by $(git config --global user.name) <$(git config --global user.email)>"

# ---------------------------------------------------------------- 4. clone / update
say "4. Repositories in $GIT_DIR"
mkdir -p "$GIT_DIR"
for repo in "$WEB_REPO" "$APP_REPO"; do
  dir="$GIT_DIR/${repo#*/}"
  if [[ -d "$dir/.git" ]]; then
    git -C "$dir" checkout -q main
    git -C "$dir" fetch -q origin
    if git -C "$dir" merge -q --ff-only origin/main 2>/dev/null; then
      ok "updated $dir"
    else
      echo "   $dir: your local main and GitHub's main have split."
      echo "   Only on this machine:"; git -C "$dir" log --oneline -10 origin/main..main | sed 's/^/     /'
      echo "   Only on GitHub:";      git -C "$dir" log --oneline -10 main..origin/main | sed 's/^/     /'
      if [[ -n "$(git -C "$dir" status --porcelain)" ]]; then
        echo "   (it also has uncommitted changes:)"; { git -C "$dir" status --short || true; } | sed -n "1,10p" | sed 's/^/     /'
      fi
      bk="backup-$(date +%Y%m%d-%H%M)"
      if ask "Make main match GitHub? Your local commits and changes are kept on branch '$bk'."; then
        if [[ -n "$(git -C "$dir" status --porcelain)" ]]; then
          git -C "$dir" stash push -q -u -m "$bk uncommitted"   # get it back with: git stash pop
        fi
        git -C "$dir" branch -q "$bk" main
        git -C "$dir" reset -q --hard origin/main
        ok "main now matches GitHub (old commits on branch $bk; uncommitted changes, if any, in git stash)"
      else
        die "stopped - sort out $dir and run again"
      fi
    fi
  else
    git clone -q "git@github.com:$repo.git" "$dir"
    ok "cloned $dir"
  fi
done
WEB="$GIT_DIR/D2r-gear"
APP="$GIT_DIR/gear-ledger-android"

# ---------------------------------------------------------------- 5. website checks
say "5. Website"
WEB_VER="$(sed -n 's/.*APP_VERSION = "\([0-9.]*\)".*/\1/p' "$WEB/data.js" | sed -n 1p)"
[[ "$WEB_VER" == "$VERSION" ]] || die "the website is at $WEB_VER, not $VERSION - nothing new to build"
ok "website main is version $WEB_VER"

author="$(git -C "$WEB" log -1 --format='%an')"
if [[ "$author" != "$MY_NAME" ]]; then
  echo "   The latest website commit is by '$author':"
  git -C "$WEB" log -1 --format='     %h %s'
  if ask "Make yourself its author? (rewrites that one commit and force-pushes main)"; then
    git -C "$WEB" commit -q --amend --no-edit --reset-author
    git -C "$WEB" push -q --force-with-lease origin main
    ok "author fixed and pushed"
  fi
else
  ok "latest commit is yours"
fi

# ---------------------------------------------------------------- 6. app version + build
say "6. Android app version $VERSION"
cd "$APP"
CUR="$(sed -n 's/.*"version": *"\([0-9.]*\)".*/\1/p' package.json | sed -n 1p)"
if [[ "$CUR" != "$VERSION" ]]; then
  sed -i "0,/\"version\": *\"$CUR\"/s//\"version\": \"$VERSION\"/" package.json
  git commit -qam "$VERSION"
  git push -q origin main
  ok "package.json $CUR -> $VERSION, pushed"
else
  ok "package.json already $VERSION"
fi

say "Starting the \"$WORKFLOW\" build on GitHub"
prev="$(gh run list -R "$APP_REPO" -w "$WORKFLOW" -L1 --json databaseId -q '.[0].databaseId' 2>/dev/null || true)"
gh workflow run "$WORKFLOW" -R "$APP_REPO"
id=""
for _ in {1..30}; do
  sleep 4
  id="$(gh run list -R "$APP_REPO" -w "$WORKFLOW" -L1 --json databaseId -q '.[0].databaseId')"
  [[ -n "$id" && "$id" != "$prev" ]] && break
  id=""
done
[[ -n "$id" ]] || die "the build didn't start - check https://github.com/$APP_REPO/actions"
ok "build $id started"

# ---------------------------------------------------------------- 7. wait + download
say "7. Waiting for the build (about 5 minutes)"
if ! gh run watch "$id" -R "$APP_REPO" --exit-status; then
  echo
  gh run view "$id" -R "$APP_REPO" --log-failed | tail -40
  die "the build failed (log above)"
fi
rm -rf "$OUT"
gh run download "$id" -R "$APP_REPO" -D "$OUT"
AAB="$(find "$OUT" -name '*.aab' | sed -n 1p)"
[[ -n "$AAB" ]] || die "no .aab in the build's files - see $OUT"

say "Done"
echo "   App bundle: $AAB"
echo
echo "   Upload it in Play Console:"
echo "     Perfect Roll -> Test and release -> Closed testing -> Alpha -> Create new release"
echo "     -> Upload the .aab -> release notes -> Next -> Save -> Publishing overview -> Send for review"
