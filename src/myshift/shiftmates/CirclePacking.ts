/**
 * Packs circles of falling size into a circle of radius 1 around the origin, like a group avatar.
 * A straight port of `mobile/Screens/Shiftmates/CirclePacking.swift`.
 *
 * Every strategy runs the same steps: give each circle a size, lay out a first arrangement, settle
 * it by pushing overlaps apart while pulling everything toward the middle, then scale it until it
 * fills the circle. Circles come back largest first.
 */

export type Strategy =
  /** Each circle tangent to two on the outside of the cluster, the bubble-chart look. */
  | "frontChain"
  /** Rings around the largest circle, each holding as many as fit. */
  | "concentricRings"
  /** Everyone on one ring. */
  | "singleOrbit"

export type Options = {
  /** The smallest circle's radius over the largest's. 1 makes them all the same size. */
  dropoff: number
  /** How sizes fall from largest to smallest: 0 steps evenly, 1 falls fast and then levels off. */
  curve: number
  /** Space between circles, in radii of the outer circle. */
  gap: number
  /** Space between the cluster and the outer circle's edge, as a share of its radius. */
  inset: number
  /** Settling passes. More is tighter and more even. */
  relaxIterations: number
  /** How strongly settling pulls everything toward the middle. */
  compaction: number
  /** Keeps the largest circle at the middle. */
  centerAnchor: boolean
}

export const DEFAULT_OPTIONS: Options = {
  dropoff: 0.55,
  curve: 0.5,
  gap: 0.02,
  inset: 0.02,
  relaxIterations: 40,
  compaction: 0.5,
  centerAnchor: false,
}

export type Circle = { centerX: number; centerY: number; radius: number }

export function pack(count: number, strategy: Strategy, options: Partial<Options> = {}): Circle[] {
  const o = { ...DEFAULT_OPTIONS, ...options }
  if (count <= 0) return []
  // The gap rides along as extra radius while laying out, and comes off before the fit.
  const pad = o.gap / 2
  const radii = sizes(count, o.dropoff, o.curve).map((r) => r + pad)

  const circles =
    strategy === "frontChain" ? frontChain(radii) : strategy === "concentricRings" ? concentricRings(radii, o.centerAnchor) : singleOrbit(radii)

  relax(circles, o.relaxIterations, o.compaction, o.centerAnchor)
  separate(circles, o.centerAnchor)
  for (const c of circles) c.radius -= pad
  fit(circles, o.inset)
  return circles
}

// MARK: - Sizes

/** Radii from 1 down to `dropoff`, shaped by `curve`. */
export function sizes(count: number, dropoff: number, curve: number): number[] {
  if (count <= 1) return count === 1 ? [1] : []
  const end = Math.max(0.01, dropoff)
  const gamma = 1 - curve * 0.8
  return Array.from({ length: count }, (_, index) => {
    const progress = index / (count - 1)
    return end + (1 - end) * Math.pow(1 - progress, gamma)
  })
}

// MARK: - First arrangements

/** Moves `circle` so it touches both `first` and `second`. */
function place(circle: Circle, first: Circle, second: Circle) {
  const deltaX = second.centerX - first.centerX
  const deltaY = second.centerY - first.centerY
  const distanceSquared = deltaX * deltaX + deltaY * deltaY
  if (!(distanceSquared > 0)) {
    circle.centerX = first.centerX + first.radius + circle.radius
    circle.centerY = first.centerY
    return
  }
  const toFirst = Math.pow(first.radius + circle.radius, 2)
  const toSecond = Math.pow(second.radius + circle.radius, 2)
  if (toFirst > toSecond) {
    const along = (distanceSquared + toSecond - toFirst) / (2 * distanceSquared)
    const across = Math.sqrt(Math.max(0, toSecond / distanceSquared - along * along))
    circle.centerX = second.centerX - along * deltaX - across * deltaY
    circle.centerY = second.centerY - along * deltaY + across * deltaX
  } else {
    const along = (distanceSquared + toFirst - toSecond) / (2 * distanceSquared)
    const across = Math.sqrt(Math.max(0, toFirst / distanceSquared - along * along))
    circle.centerX = first.centerX + along * deltaX - across * deltaY
    circle.centerY = first.centerY + along * deltaY + across * deltaX
  }
}

function overlap(lhs: Circle, rhs: Circle): boolean {
  const reach = lhs.radius + rhs.radius - 1e-6
  const deltaX = rhs.centerX - lhs.centerX
  const deltaY = rhs.centerY - lhs.centerY
  return reach > 0 && reach * reach > deltaX * deltaX + deltaY * deltaY
}

/**
 * Front-chain packing, the algorithm behind d3's `packSiblings`. Each new circle is placed
 * touching the two at the front of the chain around the cluster; if it hits another circle on
 * the chain, the chain is cut back to that circle and the placement tried again.
 */
function frontChain(radii: number[]): Circle[] {
  const circles: Circle[] = radii.map((radius) => ({ centerX: 0, centerY: 0, radius }))
  const count = circles.length
  if (count <= 1) return circles
  circles[0].centerX = -circles[0].radius
  circles[1].centerX = circles[1].radius
  if (count <= 2) return circles
  place(circles[2], circles[0], circles[1])

  // The chain, as each circle's neighbors on it.
  const next = Array.from({ length: count }, (_, i) => i)
  const previous = Array.from({ length: count }, (_, i) => i)
  let front = 0
  let back = 1
  next[0] = 1
  next[1] = 2
  next[2] = 0
  previous[1] = 0
  previous[2] = 1
  previous[0] = 2

  let index = 3
  while (index < count) {
    place(circles[index], circles[front], circles[back])

    // Walk out from the front both ways looking for a collision, always advancing the side
    // that has covered less of the chain so far.
    let forward = next[back]
    let backward = previous[front]
    let forwardLength = circles[back].radius
    let backwardLength = circles[front].radius
    let collided = false
    do {
      if (forwardLength <= backwardLength) {
        if (overlap(circles[forward], circles[index])) {
          back = forward
          next[front] = back
          previous[back] = front
          collided = true
          break
        }
        forwardLength += circles[forward].radius
        forward = next[forward]
      } else {
        if (overlap(circles[backward], circles[index])) {
          front = backward
          next[front] = back
          previous[back] = front
          collided = true
          break
        }
        backwardLength += circles[backward].radius
        backward = previous[backward]
      }
    } while (forward !== next[backward])
    if (collided) continue

    // Placed: add it to the chain, then move the front to the pair closest to the middle so
    // the cluster grows evenly instead of running off one way.
    previous[index] = front
    next[index] = back
    next[front] = index
    previous[back] = index
    back = index

    const score = (node: number) => {
      const first = circles[node]
      const second = circles[next[node]]
      const sum = first.radius + second.radius
      const midX = (first.centerX * second.radius + second.centerX * first.radius) / sum
      const midY = (first.centerY * second.radius + second.centerY * first.radius) / sum
      return midX * midX + midY * midY
    }
    let best = score(front)
    let node = next[index]
    while (node !== back) {
      const value = score(node)
      if (value < best) {
        best = value
        front = node
      }
      node = next[node]
    }
    back = next[front]
    index += 1
  }
  return circles
}

/** One circle in the middle and the rest on rings around it, each ring taking as many as fit. */
function concentricRings(radii: number[], centerAnchor: boolean): Circle[] {
  const circles: Circle[] = radii.map((radius) => ({ centerX: 0, centerY: 0, radius }))
  if (circles.length <= 1) return circles
  const start = centerAnchor ? 1 : 0
  let ringRadius = centerAnchor ? circles[0].radius + circles[start].radius : circles[0].radius
  let index = start
  while (index < circles.length) {
    // How many of the rest fit around this ring before it closes.
    let fit = 0
    let arc = 0
    while (index + fit < circles.length) {
      const step = 2 * Math.asin(Math.min(1, circles[index + fit].radius / ringRadius))
      if (arc + step > Math.PI * 2 && fit > 0) break
      arc += step
      fit += 1
    }
    const spread = Math.max(arc, Math.PI * 2)
    let angle = -Math.PI / 2
    let widest = 0
    for (let offset = 0; offset < fit; offset++) {
      const radius = circles[index + offset].radius
      const share = ((2 * Math.asin(Math.min(1, radius / ringRadius))) / spread) * Math.PI * 2
      angle += share / 2
      circles[index + offset].centerX = Math.cos(angle) * ringRadius
      circles[index + offset].centerY = Math.sin(angle) * ringRadius
      angle += share / 2
      widest = Math.max(widest, radius)
    }
    ringRadius += widest * 2
    index += fit
  }
  return circles
}

/** Everyone on one ring, each taking a share of it as wide as they are. */
function singleOrbit(radii: number[]): Circle[] {
  if (radii.length <= 1) return radii.map((radius) => ({ centerX: 0, centerY: 0, radius }))
  const perimeter = radii.reduce((sum, r) => sum + r * 2, 0)
  const ringRadius = (perimeter / (Math.PI * 2)) * 1.05
  let angle = -Math.PI / 2
  return radii.map((radius) => {
    const share = ((radius * 2) / perimeter) * Math.PI * 2
    angle += share / 2
    const circle = { centerX: Math.cos(angle) * ringRadius, centerY: Math.sin(angle) * ringRadius, radius }
    angle += share / 2
    return circle
  })
}

// MARK: - Settling

/** Pushes every overlapping pair apart, the larger circle moving less. Returns the worst overlap. */
function separatePass(circles: Circle[], pinFirst: boolean): number {
  let worst = 0
  for (let first = 0; first < circles.length; first++) {
    for (let second = first + 1; second < circles.length; second++) {
      let deltaX = circles[second].centerX - circles[first].centerX
      let deltaY = circles[second].centerY - circles[first].centerY
      const reach = circles[first].radius + circles[second].radius
      let distance = Math.hypot(deltaX, deltaY)
      if (!(distance < reach)) continue
      if (distance === 0) {
        deltaX = 1e-4
        deltaY = 0
        distance = 1e-4
      }
      worst = Math.max(worst, reach - distance)
      const push = (reach - distance) / distance
      const total = circles[first].radius + circles[second].radius
      const firstShare = pinFirst && first === 0 ? 0 : circles[second].radius / total
      const secondShare = pinFirst && second === 0 ? 0 : circles[first].radius / total
      circles[first].centerX -= deltaX * push * firstShare
      circles[first].centerY -= deltaY * push * firstShare
      circles[second].centerX += deltaX * push * secondShare
      circles[second].centerY += deltaY * push * secondShare
    }
  }
  return worst
}

/** Separates until nothing overlaps, since overlapping avatars look broken. */
function separate(circles: Circle[], pinFirst: boolean) {
  for (let i = 0; i < 400; i++) {
    if (separatePass(circles, pinFirst) < 1e-5) return
  }
}

/** Alternates separating with a pull toward the middle, which closes the gaps separating opens. */
function relax(circles: Circle[], iterations: number, compaction: number, pinFirst: boolean) {
  for (let i = 0; i < iterations; i++) {
    separatePass(circles, pinFirst)
    if (!(compaction > 0)) continue
    const center = centerOfMass(circles)
    const pull = compaction * 0.06
    circles.forEach((c, index) => {
      if (pinFirst && index === 0) return
      c.centerX += (center.x - c.centerX) * pull
      c.centerY += (center.y - c.centerY) * pull
    })
  }
}

function centerOfMass(circles: Circle[]): { x: number; y: number } {
  const mass = circles.reduce((sum, c) => sum + c.radius * c.radius, 0)
  if (!(mass > 0)) return { x: 0, y: 0 }
  const sumX = circles.reduce((sum, c) => sum + c.centerX * c.radius * c.radius, 0)
  const sumY = circles.reduce((sum, c) => sum + c.centerY * c.radius * c.radius, 0)
  return { x: sumX / mass, y: sumY / mass }
}

// MARK: - Fit

/**
 * The smallest circle around all of them, found by stepping toward whichever circle reaches
 * furthest with a shrinking step.
 */
function enclosingCircle(circles: Circle[]): Circle {
  if (circles.length <= 1) return circles[0] ? { ...circles[0] } : { centerX: 0, centerY: 0, radius: 0 }
  let centerX = circles.reduce((sum, c) => sum + c.centerX, 0) / circles.length
  let centerY = circles.reduce((sum, c) => sum + c.centerY, 0) / circles.length
  let step = 1
  for (let i = 0; i < 240; i++) {
    const reach = (c: Circle) => Math.hypot(c.centerX - centerX, c.centerY - centerY) + c.radius
    // Swift's `max(by:)` keeps the first of equal maxima.
    let worst = circles[0]
    for (const c of circles) if (reach(worst) < reach(c)) worst = c
    centerX += (worst.centerX - centerX) * step * 0.5
    centerY += (worst.centerY - centerY) * step * 0.5
    step *= 0.97
  }
  const radius = Math.max(...circles.map((c) => Math.hypot(c.centerX - centerX, c.centerY - centerY) + c.radius))
  return { centerX, centerY, radius }
}

/** Centers the cluster on the origin and scales it to fill the unit circle. */
function fit(circles: Circle[], inset: number) {
  const hull = enclosingCircle(circles)
  if (!(hull.radius > 0)) return
  const scale = (1 - inset) / hull.radius
  for (const c of circles) {
    c.centerX = (c.centerX - hull.centerX) * scale
    c.centerY = (c.centerY - hull.centerY) * scale
    c.radius *= scale
  }
}
