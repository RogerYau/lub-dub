import { smooth } from "./cycle.ts";

// Both caval ends at the atrial junction follow the right atrium, tapering
// to stationary distal vessels. Pulmonary veins similarly follow the LA.
export function venousAttachment(name: string, x: number, y: number) {
  if (name === "Superior vena cava") return smooth((1.38 - y) / 0.53);
  if (name === "Inferior vena cava") return smooth((y + 1.15) / 0.38);
  if (name.startsWith("Right") && name.includes("pulmonary vein"))
    return smooth((x + 1.12) / 0.48);
  if (name.startsWith("Left") && name.includes("pulmonary vein"))
    return smooth((0.68 - x) / 0.48);
  return 0;
}
