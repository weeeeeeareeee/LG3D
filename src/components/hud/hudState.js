import { ref } from "vue";
import dashboardData from "./dashboardData.json";

export const devices = ref(dashboardData.devices.map((device) => ({ ...device })));
