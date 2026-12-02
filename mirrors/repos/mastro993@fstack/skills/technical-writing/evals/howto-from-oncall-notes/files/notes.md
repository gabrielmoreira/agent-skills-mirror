rotating the orders db password (prod)

so basically you just need vaultctl and access to the orders-prod namespace. please make sure you're on the VPN first!

- simply generate a new pw: vaultctl secret rotate orders/db --env prod, it prints the new version number
- then you update the k8s secret, run kubectl -n orders-prod rollout restart deploy/orders-api and wait for pods to be ready (kubectl -n orders-prod rollout status deploy/orders-api)
- revoke the old one with vaultctl secret revoke orders/db --env prod --version <old version>. careful, once revoked the old pw stops working immediately so any pod not restarted will lose db access!!
- check the api is healthy: curl https://orders.internal.example/healthz should say ok

auto-rotation is coming soon so this will go away eventually :)
