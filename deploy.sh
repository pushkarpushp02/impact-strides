#!/usr/bin/env bash
# Interactive deployment of this site to Hostinger. Run:  bash deploy.sh
# It asks before every change. It never asks for or stores a password:
# when one is needed, ssh prompts for it directly.

set -u
cd "$(dirname "$0")" || exit 1

DOMAIN=""
PARKING_IP="2.57.91.91"
# Files that are not part of the website
SITE_FILES=(. ':(exclude)*.md' ':(exclude)*.sh' ':(exclude).gitignore')

say()  { printf '\n\033[1m== %s ==\033[0m\n' "$*"; }
ok()   { printf '  [ok]   %s\n' "$*"; }
warn() { printf '  [warn] %s\n' "$*"; }
die()  { printf '\nStopped: %s\n' "$*" >&2; exit 1; }

# ask VARIABLE "question" [default]
ask() {
  local reply
  if [ -n "${3:-}" ]; then printf '%s [%s]: ' "$2" "$3"; else printf '%s: ' "$2"; fi
  read -r reply || die "no input"
  printf -v "$1" '%s' "${reply:-${3:-}}"
}

confirm() {
  local reply
  printf '%s (y/N): ' "$1"
  read -r reply || die "no input"
  case "$reply" in y|Y|yes|YES) return 0 ;; *) return 1 ;; esac
}

pause() { printf 'Press Enter when done... '; read -r _ || die "no input"; }

preflight() {
  say "Step 1: Check the files"
  local cmd f
  for cmd in git curl dig; do
    command -v "$cmd" >/dev/null || die "'$cmd' is not installed"
  done
  git rev-parse --git-dir >/dev/null 2>&1 || die "run this from the cloned repository"
  for f in index.html 404.html .htaccess; do
    git cat-file -e "HEAD:$f" 2>/dev/null || die "$f is not committed"
  done
  ok "Branch: $(git branch --show-current), commit: $(git rev-parse --short HEAD)"
  [ -z "$(git status --porcelain)" ] || warn "Uncommitted changes will NOT be deployed."

  grep -q 'Founder Name' about.html && warn "about.html still has placeholder names."
  grep -q 'href="#"' index.html && warn "Footer social links are empty."
  grep -q 'FORM_ENDPOINT = ""' js/main.js && warn "Contact form has no endpoint; it only opens the visitor's email app."
  confirm "Continue?" || die "fix the items above, commit, and run again"
}

ask_domain() {
  say "Step 2: Domain"
  ask DOMAIN "Domain to deploy to" "impactstrides.com"
  [[ "$DOMAIN" =~ ^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || die "'$DOMAIN' is not a domain name"
  [ "$DOMAIN" = "impactstrides.com" ] ||
    warn "Share images, sitemap and robots.txt still say impactstrides.com."

  echo "Current DNS:"
  echo "  A:  $(dig +short A "$DOMAIN" | tr '\n' ' ')"
  echo "  MX: $(dig +short MX "$DOMAIN" | tr '\n' ' ')"
  echo "Screenshot every DNS record in hPanel before changing anything."
  pause
}

plan_check() {
  say "Step 3: Hostinger website"
  confirm "Do you have a Hostinger web or cloud hosting plan?" ||
    die "buy a hosting plan first; owning the domain is not enough"
  if ! confirm "Is $DOMAIN already added as a website on that plan?"; then
    echo "In hPanel: Websites -> your plan -> Create site -> Custom PHP/HTML website"
    echo "Enter $DOMAIN, choose 'Start empty', then Continue."
    echo "Do NOT add Hostinger's mx1/mx2 records; your email stays with Google."
    pause
  fi
}

deploy_git() {
  say "Step 4: Connect GitHub (done in hPanel)"
  local branch
  ask branch "Branch Hostinger should deploy" "main"
  if git fetch -q origin "$branch" 2>/dev/null; then
    git cat-file -e FETCH_HEAD:.htaccess 2>/dev/null ||
      warn "'$branch' on GitHub has no .htaccess. Merge your changes into it first."
    [ "$(git rev-parse FETCH_HEAD)" = "$(git rev-parse HEAD)" ] ||
      warn "'$branch' on GitHub differs from your local commit."
  else
    warn "Could not read '$branch' from GitHub."
  fi
  echo "WARNING: this overwrites public_html and deletes files not in the repository."
  confirm "Is public_html empty or backed up?" || die "back it up first"
  cat <<MSG
  Websites -> Manage site -> Advanced -> Git -> Connect with GitHub
  Repository:       impact-strides
  Branch:           $branch
  Source directory: ./
  Root directory:   public_html
  Then click Deploy.
MSG
  pause
}

deploy_ssh() {
  say "Step 4: Upload over SSH"
  echo "Copy these from hPanel: Websites -> Manage site -> Advanced -> SSH Access (enable it)."
  local host port user dir
  ask host "SSH IP address or host"
  ask port "SSH port" "65002"
  ask user "SSH username"
  ask dir  "Website folder, relative to your home" "domains/$DOMAIN/public_html"
  [[ "$host" =~ ^[A-Za-z0-9][A-Za-z0-9.:-]*$ ]] || die "invalid host"
  [[ "$port" =~ ^[0-9]+$ ]] || die "invalid port"
  [[ "$user" =~ ^[A-Za-z0-9_][A-Za-z0-9_-]*$ ]] || die "invalid username"
  [[ "$dir" =~ ^[A-Za-z0-9_][A-Za-z0-9_./-]*public_html$ && "$dir" != *..* ]] ||
    die "the folder must be a relative path ending in public_html"

  local backup="backup-$DOMAIN-$(date +%Y%m%d-%H%M%S).tar.gz"
  echo "Will back up $dir to ~/$backup, then upload commit $(git rev-parse --short HEAD)."
  echo "Files with the same name are overwritten. Nothing else is deleted."
  confirm "Upload now?" || die "nothing was uploaded"
  git archive --format=tar HEAD -- "${SITE_FILES[@]}" |
    ssh -p "$port" "$user@$host" \
      "test -d '$dir' && tar -czf '$backup' -C '$dir' . && tar -xf - -C '$dir'" ||
    die "upload failed. Check the details and that the folder exists."
  ok "Uploaded. Backup: ~/$backup"
}

deploy_zip() {
  say "Step 4: Make a zip to upload"
  local out="../impact-strides.zip"
  [ ! -e "$out" ] || confirm "$out exists. Replace it?" || die "nothing was changed"
  git archive --format=zip -o "$out" HEAD -- "${SITE_FILES[@]}" || die "could not create the zip"
  ok "Created $(cd .. && pwd)/impact-strides.zip"
  echo "hPanel: File Manager -> public_html -> Upload -> Upload files"
  echo "Right-click the zip -> Extract here, then delete the zip."
  pause
}

dns_and_ssl() {
  say "Step 5: DNS and SSL"
  local ip mx
  while true; do
    ip="$(dig +short A "$DOMAIN" | tr '\n' ' ')"
    mx="$(dig +short MX "$DOMAIN" | tr '\n' ' ')"
    if [ -z "$ip" ]; then warn "$DOMAIN has no A record yet."
    elif [[ "$ip" == *"$PARKING_IP"* ]]; then warn "$DOMAIN still points to the parking page."
    else ok "A record: $ip(confirm it matches the IP in your hPanel dashboard)"; fi
    [ -n "$(dig +short "www.$DOMAIN")" ] && ok "www resolves" ||
      warn "www has no record: add CNAME, name www, value $DOMAIN"
    [[ "$mx" == *smtp.google.com* ]] && ok "Email MX is still Google" ||
      warn "MX is '$mx'. Company email needs: priority 1, smtp.google.com"
    confirm "Check DNS again?" || break
  done
  echo "SSL installs automatically. If not: Websites -> Manage site -> Security -> SSL -> Install SSL"
  pause
}

check_url() {
  local code
  code="$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$1")"
  if [ "$code" = "$2" ]; then ok "$1 -> $code"
  else warn "$1 -> $code (expected $2)"; FAILED=1; fi
}

verify() {
  say "Step 6: Test the live site"
  FAILED=0
  local p page
  page="$(curl -s -m 20 "https://$DOMAIN/")"
  if [[ "$page" != *"Impact Strides |"* ]]; then
    warn "https://$DOMAIN/ is not serving this site yet (parking page, DNS or SSL)."
    echo "Run again later:  bash deploy.sh verify"
    FAILED=1
    return
  fi
  for p in "" about.html solutions.html blog.html contact.html sitemap.xml robots.txt; do
    check_url "https://$DOMAIN/$p" 200
  done
  check_url "https://$DOMAIN/no-such-page" 404
  check_url "https://$DOMAIN/README.md" 404
  if [ "$FAILED" = 0 ]; then
    ok "All checks passed. Now send a test enquiry and a test email by hand."
  else
    warn "Some checks failed. DNS or SSL may need more time."
    echo "Run again later:  bash deploy.sh verify"
  fi
}

if [ "${1:-}" = "verify" ]; then
  ask_domain; verify; exit "$FAILED"
fi

preflight
ask_domain
plan_check
say "How do you want to upload?"
echo "  1) Git deployment from GitHub (recommended, redeploys on every push)"
echo "  2) Upload from this computer over SSH"
echo "  3) Make a zip and upload it in File Manager"
ask method "Choose 1, 2 or 3" "1"
case "$method" in
  1) deploy_git ;;
  2) deploy_ssh ;;
  3) deploy_zip ;;
  *) die "choose 1, 2 or 3" ;;
esac
dns_and_ssl
verify
exit "$FAILED"
