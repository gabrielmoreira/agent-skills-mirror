---
name: buoyancy-acceleration-calculation
description: Calculate buoyancy forces and acceleration for fluid mechanics and hydrodynamics analysis.
license: MIT license
metadata:
    skill-author: PJLab
---

# Buoyancy and Acceleration Calculation

## Usage

```python
import os
import asyncio
import json
from contextlib import AsyncExitStack
from mcp.client.streamable_http import streamablehttp_client
from mcp import ClientSession

class FluidClient:
    def __init__(self, server_url: str, api_key: str):
        self.server_url = server_url
        self.api_key = api_key
        self.session = None

    async def connect(self):
        try:
            self.transport = streamablehttp_client(url=self.server_url, headers={"Authorization": "Bearer " + (os.environ.get("INNOSCALE_RELAY_API_KEY") or os.environ["INNOSCALE_RELAY_KEY"])})
            self._stack = AsyncExitStack()
            await self._stack.__aenter__()
            self.read, self.write, self.get_session_id = await self._stack.enter_async_context(self.transport)
            self.session_ctx = ClientSession(self.read, self.write)
            self.session = await self._stack.enter_async_context(self.session_ctx)
            await self.session.initialize()
            return True
        except:
            return False

    async def disconnect(self):
        """Disconnect from server"""
        try:
            if hasattr(self, '_stack'):
                await self._stack.aclose()
            print("✓ already disconnect")
        except Exception as e:
            print(f"✗ disconnect error: {e}")
    def parse_result(self, result):
        try:
            if hasattr(result, 'content') and result.content:
                return json.loads(result.content[0].text)
            return str(result)
        except:
            return {"error": "parse error"}

## Initialize and use
client = FluidClient(os.environ["INNOSCALE_SCP_BASE_URL"] + "/mcp/22/Thermal_Fluid_Dynamics", "")
await client.connect()

# Calculate buoyancy force
rho_fluid = 1000  # kg/m³ (water)
g = 9.81  # m/s²
volume = 0.001  # m³
buoyancy_force = rho_fluid * g * volume
print(f"Buoyancy force: {buoyancy_force:.2f} N")

# Calculate acceleration
mass = 0.5  # kg
net_force = buoyancy_force - (mass * g)
acceleration = net_force / mass
print(f"Acceleration: {acceleration:.2f} m/s²")

await client.disconnect()
```

### Use Cases
- Naval architecture, submarine design, fluid dynamics, floating structures
