# Icons

Put official product icons here as `<name>.svg` and use them with `{{ICON:<name>}}` in slides.html.

Sources (download them yourself; they are not shipped with the kit):
- Azure architecture icons: https://learn.microsoft.com/azure/architecture/icons/
- Microsoft Fabric icons: https://github.com/microsoft/fabric-samples (icons) and the Fabric design guidance
- Product SVGs from official product pages or az-icons.com (check the product name and the current version)

Rules: one file per product, named by product (foundry-iq.svg, agent-service.svg, policy.svg); the right icon for the
right product; no background tile. `make_sample_media.py` writes placeholder icons so the example deck builds.
