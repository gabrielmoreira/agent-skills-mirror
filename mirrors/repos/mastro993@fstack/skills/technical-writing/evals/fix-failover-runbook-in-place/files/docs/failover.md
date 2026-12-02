# Promoting The Replica

!!! IMPORTANT: PROMOTION CANNOT BE UNDONE AND IF THE OLD PRIMARY COMES BACK YOU WILL HAVE TWO
PRIMARIES AND DATA WILL DIVERGE !!!

This runbook is utilized when the primary orders database (orders-db-1) is down and needs to be
replaced by the replica (orders-db-2), which is currently kept in sync by streaming replication.

Please note that in order to do this you need the pgctl and dnsctl tools and the db-oncall role.

First of all the old primary should be fenced so that it can't come back, this is done by running
`pgctl fence --host orders-db-1` and making sure that it says fenced, and then the replica is promoted
by simply running `pgctl promote --cluster orders-db-2` which takes about 30 seconds. After that DNS
needs to be pointed at the new primary with `dnsctl set orders-db.internal.example --target
orders-db-2` and you should just wait for the TTL (60 seconds) to expire. Finally check everything is
fine with the status command mentioned above, `pgctl status --cluster orders-db-2`, which should
report role=primary!

Going forward we will automate this.
