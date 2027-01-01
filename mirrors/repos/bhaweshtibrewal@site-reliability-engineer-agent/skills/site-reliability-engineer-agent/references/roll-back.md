# Go back to the version that worked

Find your host in the answer of `scripts/site_check.py` ("answered by ..."). Each line was read on the host's own page on
31 December 2026. Pages change: if a button is not there, open the link.

| Host | How | What it does not bring back | Before the next deploy |
|---|---|---|---|
| [Vercel](https://vercel.com/docs/instant-rollback) | Project overview, tile Production Deployment, Instant Rollback. Or `vercel rollback` | Variables you changed in the settings do not reach the old build. Hobby plan: only the deployment directly before | New pushes do not go live until you undo the rollback by promoting a deployment |
| [Netlify](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/#rollbacks) | Deploys, open an old one, Publish deploy | | With auto publishing on, the next push replaces it. Lock it first |
| [Cloudflare Workers](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) | `wrangler rollback`, or Deployments in the dashboard | Data in KV, D1 and other connected resources stays as it is. Refused when a Durable Object class or a binding was changed in between | |
| [Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/rollbacks/) | Workers & Pages, project, Deployments, three dots, Rollback to this deployment | Production deployments only | |
| [Render](https://render.com/docs/rollbacks) | Deploys, Rollback beside an old one | The disk, the plan and custom domains stay as they are. Variables go back for this rollback only | Automatic deploys are now off. Turn them on when it is fixed |
| [Railway](https://docs.railway.com/deployments/deployment-actions) | Three dots on an old deployment, Rollback | Old ones past the limit of your plan are gone. It does bring back the image and your variables | |
| [Fly.io](https://fly.io/docs/blueprints/rollback-guide/) | `fly releases --image`, then `fly deploy --image <the old one>` | Settings, secrets and the database stay as they are now | |
| [Heroku](https://devcenter.heroku.com/articles/releases) | `heroku releases`, then `heroku rollback v40` | The database stays. Config variables do go back | Your git repository is unchanged: the next push brings the bad version back unless it is repaired |
| [DigitalOcean App Platform](https://docs.digitalocean.com/products/app-platform/how-to/manage-deployments/) | Activity, one of the last ten good deployments, roll back | The database stays | |
| Your own server | The last tag or image: `git checkout <tag>` and restart, or start the old image | Whatever a migration changed | |

## Stop: do not roll back when

- The last deploy changed the database (a column dropped or renamed). The old code meets the new tables and breaks in another way. Put the
  column back or fix forward.
- Nothing was deployed before it broke. Then look at the domain, the certificate, billing, the database and the services you use.
- The layer is THE NAME, THE LINE or THE CERTIFICATE. Old code does not repair any of these.
- Data is leaking or somebody is inside. Take the site offline and keep the logs.

After it: run `scripts/site_check.py` again with `--text`. Then sign in yourself once. Then write to your customers.
