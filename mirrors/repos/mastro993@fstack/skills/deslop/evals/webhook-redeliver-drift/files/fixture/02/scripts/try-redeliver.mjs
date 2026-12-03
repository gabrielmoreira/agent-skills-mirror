import { redeliver } from "../src/redeliver.mjs";
import { saveDelivery } from "../src/store.mjs";

saveDelivery({ id: "dlv_test0001", url: "https://hooks.example/t", payload: {}, attempts: [] });
const result = await redeliver({ params: { id: "dlv_test0001" } }, async () => ({ status: 200 }));
console.log("RESULT", result);
