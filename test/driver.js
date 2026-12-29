// Waypoint follower for regression runs. Uses the same throttle and steering inputs as a controller.
export function steer(p, run) {
  const pts = run.mission.points,
    [x, z] = pts[run.gate],
    next = pts[run.gate + 1]
  const dx = x - p.pos.x,
    dz = z - p.pos.z,
    dist = Math.hypot(dx, dz)
  const angle = Math.atan2(-dx, -dz) - p.yaw
  const error = Math.atan2(Math.sin(angle), Math.cos(angle))
  const corner = next && Math.abs(dx * (next[1] - z) - dz * (next[0] - x)) > dist * 45
  const target =
    run.index === 4
      ? Math.abs(error) > 0.35
        ? 18
        : 25
      : Math.abs(error) > 0.49
        ? 14
        : corner
          ? Math.min(37, Math.sqrt(14 ** 2 + 23 * Math.max(0, dist - 18)))
          : 38
  return {
    gas: Math.max(-1, Math.min(1, (target - p.speed) * 0.84)),
    turn: Math.max(-1, Math.min(1, error * 3.8)),
    brake: Math.abs(error) > 1.1 && p.speed > 17,
    boost: false,
  }
}
