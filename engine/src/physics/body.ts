export type PhysicsBody = { x: number; z: number; vx: number; vz: number };

export function integrate(body: PhysicsBody, dt: number): void {
  body.x += body.vx * dt;
  body.z += body.vz * dt;
}
