#!/bin/bash
set -u

mkdir -p /logs/verifier

# Guarantee a reward file exists even if this script is interrupted or hits an
# unexpected error before the explicit write below. Defaults to 0 (fail); the
# success path overwrites it with 1.
echo 0 > /logs/verifier/reward.txt
trap 'if [ ! -s /logs/verifier/reward.txt ]; then echo 0 > /logs/verifier/reward.txt; fi' EXIT

# Check for a valid working directory
if [ "$PWD" = "/" ]; then
    echo "Error: No working directory set. Please set a WORKDIR in your Dockerfile before running this script."
    exit 1
fi

python3 -m pip install --quiet --no-cache-dir --break-system-packages \
    --no-index --find-links=/opt/verifier/wheels \
    pytest==8.4.1 pytest-json-ctrf==0.3.5

set +e
python3 -m pytest -o cache_dir=/tmp/pytest_cache \
    --ctrf /logs/verifier/ctrf.json /tests/test_outputs.py -rA

# Produce reward file (REQUIRED)
if [ $? -eq 0 ]; then
    echo 1 > /logs/verifier/reward.txt
else
    echo 0 > /logs/verifier/reward.txt
fi
