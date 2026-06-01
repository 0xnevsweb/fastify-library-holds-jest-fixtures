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

set +e
python3 -m pytest --ctrf /logs/verifier/ctrf.json /tests/test_outputs.py -rA

# Produce reward file (REQUIRED)
if [ $? -eq 0 ]; then
    echo 1 > /logs/verifier/reward.txt
else
    echo 0 > /logs/verifier/reward.txt
fi
