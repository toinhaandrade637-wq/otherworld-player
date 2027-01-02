// R19 studio guide. Angles are in radians, distances in the model stay in mm.
// Sample only changes to the face, leaving the host in control of the camera.
export function expressionRig(gpu) {
  const { input, guide, movement } = gpu
  const value = [0, 0, 0, 0], target = value.slice(), velocity = value.slice()
  const limit = (x, min) => Number.isFinite(x) ? Math.max(min, Math.min(1, x)) : 0
  const ease = t => t * t * (3 - 2 * t)
  let frame = null, timer = null, previous = null, closed = 0
  let automatic = false, elapsed = null, disposed = false

  function request() {
    if (!disposed && frame === null) frame = requestAnimationFrame(update)
  }

  function schedule(first) {
    timer = setTimeout(() => {
      timer = null
      if (!automatic || disposed) return
      elapsed = 0
      request()
    }, first ? 750 + 850 * Math.random() : 2700 + 3100 * Math.random())
  }

  function update(now) {
    frame = null
    if (disposed) return
    const ms = previous === null ? 16 : Math.max(1, Math.min(50, now - previous))
    previous = now
    let moving = false, changed = false
    // Exact critically damped response. On release the cheek retains its
    // velocity briefly, then settles without pulling past the resting pose.
    for (let i = 0; i < 4; ++i) {
      const error = value[i] - target[i]
      if (!error && !velocity[i]) continue
      const rate = i < 2 ? .035 : target[i] ? .044 : .023
      const decay = Math.exp(-rate * ms)
      const step = (velocity[i] + rate * error) * ms
      value[i] = target[i] + (error + step) * decay
      velocity[i] = (velocity[i] - rate * step) * decay
      if (Math.abs(value[i] - target[i]) < .002 && Math.abs(velocity[i]) < .0002) {
        value[i] = target[i]
        velocity[i] = 0
      } else moving = true
      changed = true
    }
    let lid = 0
    if (elapsed !== null) {
      elapsed += ms
      if (elapsed < 80) lid = ease(elapsed / 80)
      else if (elapsed < 108) lid = 1
      else if (elapsed < 268) lid = ease((268 - elapsed) / 160)
      else {
        elapsed = null
        if (automatic) schedule(false)
      }
    }
    if (changed || closed !== lid) {
      closed = lid
      input[9] = 3
      guide[11] = value[0] * .079
      guide[12] = value[1] * (value[1] < 0 ? .056 : .049)
      guide[13] = guide[14] = lid
      // Zhou already holds a small smile at rest. Engage both cheeks
      // with a slight lead on the side the viewer lifted. The rig
      // applies a further 1.55 gain to cheek, lid and mouth together.
      // The fitted lateral canthus closes before the central lid.
      // Ease the last part of the drag, including simultaneous pulls.
      const drive = x => x / (1 + .65*x)
      const a = drive(value[2]), b = drive(value[3])
      const smile = Math.max(a, b)
      guide[47] = .297 * smile + .0462 * a
      guide[48] = .297 * smile + .0462 * b
      movement.sample = true
      gpu.wake()
    }
    if (moving || elapsed !== null) request()
    else previous = null
  }

  function reset() {
    if (disposed) return
    if (frame !== null) cancelAnimationFrame(frame)
    if (timer !== null) clearTimeout(timer)
    timer = frame = previous = elapsed = null
    automatic = false
    closed = 0
    value.fill(0)
    velocity.fill(0)
    target.fill(0)
    guide.fill(0)
    input[28] = input[29] = input[48] = input[49] = 0
    gpu.play(false)
  }

  reset()
  return {
    gaze(x, y) {
      target[0] = limit(x, -1)
      target[1] = limit(y, -1)
      request()
    },
    smile(left, right) {
      target[2] = limit(left, 0)
      target[3] = limit(right, 0)
      request()
    },
    relax() {
      target[2] = target[3] = 0
      request()
    },
    blink(on) {
      if (disposed || automatic === Boolean(on)) return
      automatic = Boolean(on)
      if (automatic) schedule(true)
      else {
        if (timer !== null) clearTimeout(timer)
        timer = elapsed = null
        if (closed) request()
      }
    },
    reset,
    dispose() {
      reset()
      disposed = true
    }
  }
}
