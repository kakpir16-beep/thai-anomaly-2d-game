const ANOMALIES = [
  { id: "sign_text", name: "ป้ายเลขเปลี่ยนข้อความ" },
  { id: "fan_spin", name: "พัดลมตั้งพื้นหมุนผิดปกติ" },
  { id: "basin_prop", name: "ขันน้ำทองเหลืองวางขวางทาง" },
  { id: "light_flicker", name: "แสงไฟมืดผิดปกติ" }
];

function createAnomalyPool() {
  return [...ANOMALIES].sort(() => Math.random() - 0.5);
}
