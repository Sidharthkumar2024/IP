#!/usr/bin/env bash
set -euo pipefail

fail() { printf 'Deployment stopped: %s\n' "$*" >&2; exit 1; }

if (( $# > 1 )); then
  fail 'Usage: PROJECT_ID=your-project-id ./scripts/deploy-gcp.sh (or pass the project ID as the only argument).'
fi
PROJECT_ID="${1:-${PROJECT_ID:-}}"
[[ -n "$PROJECT_ID" ]] || fail 'Set PROJECT_ID explicitly. No project will be guessed from your gcloud defaults.'
[[ "$PROJECT_ID" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || fail 'PROJECT_ID must be a Google Cloud project ID, not its display name or project number.'
SERVICE_NAME="${SERVICE_NAME:-moments-fashion}"
REGION="${REGION:-asia-south1}"
[[ "$SERVICE_NAME" =~ ^[a-z]([a-z0-9-]{0,61}[a-z0-9])?$ ]] || fail 'Invalid Cloud Run service name.'
[[ "$REGION" =~ ^[a-z]+-[a-z0-9]+[0-9]$ ]] || fail 'Invalid Cloud Run region.'

command -v gcloud >/dev/null 2>&1 || fail 'Google Cloud CLI is missing. Install it from https://cloud.google.com/sdk/docs/install, then run gcloud auth login.'
command -v node >/dev/null 2>&1 || fail 'Node.js 22 or newer is required.'
command -v npm >/dev/null 2>&1 || fail 'npm is required.'
command -v curl >/dev/null 2>&1 || fail 'curl is required for the public endpoint check.'

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd -- "$PROJECT_ROOT"

# Everything above the services-enable call is read-only in Google Cloud.
ACCOUNT="$(gcloud auth list --filter=status:ACTIVE --format='value(account)')" || fail 'Cannot read gcloud authentication state.'
[[ -n "$ACCOUNT" ]] || fail 'No active gcloud account. Run gcloud auth login first.'
gcloud auth print-access-token >/dev/null || fail 'The active Google login is expired or unusable. Run gcloud auth login again.'
CONFIGURED_PROJECT="$(gcloud config get-value project 2>/dev/null || true)"
printf 'Google account: %s\nExplicit target project: %s\nConfigured default: %s\nRegion: %s\nService: %s\n' \
  "$ACCOUNT" "$PROJECT_ID" "${CONFIGURED_PROJECT:-(unset)}" "$REGION" "$SERVICE_NAME"

PROJECT_STATE="$(gcloud projects describe "$PROJECT_ID" --format='value(lifecycleState)')" || fail 'The explicit project does not exist or this account cannot access it.'
[[ "$PROJECT_STATE" == 'ACTIVE' ]] || fail 'The explicit project is not ACTIVE.'
BILLING_ENABLED="$(gcloud billing projects describe "$PROJECT_ID" --format='value(billingEnabled)')" || fail 'Cannot verify project billing. This account needs permission to read the project billing association.'
[[ "$BILLING_ENABLED" == 'True' || "$BILLING_ENABLED" == 'true' ]] || fail 'Billing is not enabled on this project. Link an active billing account before deploying.'

npm run build

gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  --project "$PROJECT_ID" --quiet

gcloud run deploy "$SERVICE_NAME" \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --source "$PROJECT_ROOT" \
  --allow-unauthenticated \
  --port 8080 \
  --cpu 1 \
  --memory 256Mi \
  --cpu-throttling \
  --concurrency 80 \
  --min 0 \
  --max 2 \
  --timeout 60 \
  --quiet

SERVICE_URL="$(gcloud run services describe "$SERVICE_NAME" --project "$PROJECT_ID" --region "$REGION" --format='value(status.url)')"
[[ "$SERVICE_URL" == https://* ]] || fail 'Deployment returned no HTTPS service URL. Check the Cloud Run service status.'
printf '\nDeployed endpoint: %s\n' "$SERVICE_URL"
curl --fail --silent --show-error --retry 4 --retry-delay 2 --max-time 30 "$SERVICE_URL/" >/dev/null || \
  fail "Cloud Run deployed, but its public homepage did not pass the HTTP check: $SERVICE_URL"
printf 'Public homepage HTTP check passed: %s\n' "$SERVICE_URL"
