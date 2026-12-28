#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
cp fixture/local/tests/test_minimum_order.py unpushed-test.py
bash ./setup-fixture.sh
# One commit the user has not pushed.
mv unpushed-test.py repo/tests/test_minimum_order.py
git -C repo commit -qam "test(coupons): cover an order of exactly the minimum"
