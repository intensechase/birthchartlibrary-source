#!/bin/bash
# Installed on Helsinki as /root/deploy-bcl.sh (mode 700). GitHub's deploy key
# is forced to run only this file (authorized_keys: restrict,command=...).
# Stdin (the migration login) passes through to deploy/deploy.sh.
set -euo pipefail
cd /root/bcl
git pull -q origin main
exec bash deploy/deploy.sh
