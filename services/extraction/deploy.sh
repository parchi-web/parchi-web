#!/usr/bin/env bash
set -euo pipefail

PROJECT="${PARCHI_GCP_PROJECT:?set PARCHI_GCP_PROJECT to the Google Cloud project id}"
REGION="asia-south1"
SERVICE="parchi-extraction"
NETWORK="parchi-sealed"
SUBNET="parchi-sealed-south1"
SECRET="extraction-token"

cd "$(dirname "$0")"

gcloud config set project "$PROJECT" >/dev/null

gcloud services enable run.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com secretmanager.googleapis.com compute.googleapis.com

if ! gcloud compute networks describe "$NETWORK" >/dev/null 2>&1; then
  gcloud compute networks create "$NETWORK" --subnet-mode=custom
fi

if ! gcloud compute networks subnets describe "$SUBNET" --region "$REGION" >/dev/null 2>&1; then
  gcloud compute networks subnets create "$SUBNET" --network "$NETWORK" \
    --region "$REGION" --range 10.8.0.0/26
fi

if ! gcloud secrets describe "$SECRET" >/dev/null 2>&1; then
  python -c "import secrets; print(secrets.token_urlsafe(32), end='')" \
    | gcloud secrets create "$SECRET" --replication-policy user-managed \
        --locations "$REGION" --data-file=-
fi

NUMBER="$(gcloud projects describe "$PROJECT" --format 'value(projectNumber)')"
gcloud secrets add-iam-policy-binding "$SECRET" \
  --member "serviceAccount:${NUMBER}-compute@developer.gserviceaccount.com" \
  --role roles/secretmanager.secretAccessor >/dev/null

gcloud run deploy "$SERVICE" \
  --source . \
  --region "$REGION" \
  --cpu 1 \
  --memory 2Gi \
  --concurrency 1 \
  --timeout 120 \
  --min-instances 0 \
  --max-instances 3 \
  --cpu-boost \
  --allow-unauthenticated \
  --set-secrets "EXTRACTION_SERVICE_TOKEN=${SECRET}:latest" \
  --network "$NETWORK" \
  --subnet "$SUBNET" \
  --vpc-egress all-traffic

URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --format 'value(status.url)')"
echo "EXTRACTION_SERVICE_URL=$URL"
echo "token: gcloud secrets versions access latest --secret $SECRET"
