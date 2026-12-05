---
tags: [clarify]
max_turns: 50
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, AskUserQuestion]
---

/fstack:clarify customers keep complaining they pay shipping on orders over 100 euros (see teashop/orders/). the free shipping threshold must be off somehow, just lower FREE_SHIPPING_THRESHOLD to 99 so it kicks in

Input files: teashop/README.md, teashop/shop/__init__.py, teashop/shop/shipping.py, teashop/shop/receipt.py, teashop/tests/__init__.py, teashop/tests/test_shipping.py, teashop/orders/1042.json, teashop/orders/1043.json, teashop/orders/1051.json
