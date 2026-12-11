// Port of `mobile/Screens/MyShift/Components/SkyPalette.swift`.
//
// The atmosphere model is a port of Horizon's gradient renderer
// (https://github.com/dnlzro/horizon), used under the MIT License:
//
// Copyright (c) 2025 Daniel Lazaro
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software
// and associated documentation files (the "Software"), to deal in the Software without
// restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
// Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or
// substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
// BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Horizon's physical model comes from "A Scalable and Production Ready Sky and Atmosphere
// Rendering Technique" (Sébastien Hillaire), by way of "Production Sky Rendering" (Andrew Helmer,
// MIT License, https://www.shadertoy.com/view/slSXRW).

import { SolarPosition } from "./solarPosition"

/** SIMD3<Double>. */
export type Vec3 = readonly [number, number, number]

export type SkyStop = {
  /** 0 at the top of the page, 1 at the bottom. */
  location: number
  /** sRGB, each component in 0...1. */
  color: Vec3
}

// MARK: - Vectors

const v3 = (x: number, y: number, z: number): Vec3 => [x, y, z]
const splat = (value: number): Vec3 => [value, value, value]
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a: Vec3, b: Vec3): Vec3 => [a[0] * b[0], a[1] * b[1], a[2] * b[2]]
const div = (a: Vec3, b: Vec3): Vec3 => [a[0] / b[0], a[1] / b[1], a[2] / b[2]]
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const length = (a: Vec3) => Math.sqrt(dot(a, a))
const normalized = (a: Vec3): Vec3 => {
  const l = length(a)
  return l > 0 ? scale(a, 1 / l) : a
}
const map3 = (a: Vec3, f: (value: number) => number): Vec3 => [f(a[0]), f(a[1]), f(a[2])]
const clampVec = (a: Vec3, lower: number, upper: number): Vec3 => map3(a, (v) => Math.min(Math.max(v, lower), upper))
const clamp = (value: number) => Math.min(Math.max(value, -1), 1)

// MARK: - Constants

/**
 * The contrast ratio white text on the top half gets: AA for large text, and AA for any text
 * when Increase Contrast is on.
 */
export const STANDARD_CONTRAST = 3.0
export const INCREASED_CONTRAST = 4.5

/** How far down the page text sits on the sky itself. Below it, the text is in cards. */
const TEXTED_HEIGHT = 0.5

/** How much chroma is multiplied by, as far as sRGB allows. */
const CHROMA_BOOST = 1.6

/** Deep navy overhead, a little lighter toward the horizon, in sRGB. */
const NIGHT_ZENITH = v3(0.035, 0.045, 0.11)
const NIGHT_HORIZON = v3(0.09, 0.1, 0.18)

/** Scattering and absorption coefficients of the media, per meter. */
const RAYLEIGH_SCATTER = v3(5.802e-6, 13.558e-6, 33.1e-6)
const MIE_SCATTER = 3.996e-6
const MIE_ABSORB = 4.44e-6
const OZONE_ABSORB = v3(0.65e-6, 1.881e-6, 0.085e-6)

/** How quickly each medium thins out with altitude, in meters. */
const RAYLEIGH_SCALE_HEIGHT = 8e3
const MIE_SCALE_HEIGHT = 1.2e3

const GROUND_RADIUS = 6_360e3
const TOP_RADIUS = 6_460e3
const SUN_INTENSITY = 1.0

/** Used both for the number of gradient stops and for the integration steps along each ray. */
const SAMPLES = 32
const FIELD_OF_VIEW_DEGREES = 75.0

const EXPOSURE = 25.0
const GAMMA = 2.2
const SUNSET_BIAS_STRENGTH = 0.1

/**
 * The color of the sky for a given height of the sun, from the zenith down to the horizon.
 *
 * It simulates single scattering through the atmosphere, the way Horizon does, and then makes
 * three changes for a page with white text on it:
 *
 * - A faint night sky is added, so the page isn't flat black once the sun is well below the
 *   horizon.
 * - The whole gradient is darkened by one factor until white text on the top half reaches a
 *   contrast ratio: 3:1, WCAG AA for large text, or more when Increase Contrast is on. The bottom
 *   half sits behind cards, so it may stay lighter. One factor for every stop keeps the
 *   gradient's shape: a bright midday sky becomes a deeper one, not a flat band.
 * - Chroma is raised, since darkening Horizon's pale daytime blue would otherwise leave a slate
 *   grey rather than a clear sky.
 *
 * The stops for the sun at `altitude` radians above the horizon, top to bottom, dark enough
 * that white text on the top half has at least `minimumContrast`.
 */
export function skyStops(altitude: number, minimumContrast: number = STANDARD_CONTRAST): SkyStop[] {
  const sky = Array.from({ length: SAMPLES }, (_, index) => {
    const height = index / (SAMPLES - 1)
    return { location: 1 - height, light: linear(skyColor(height, altitude)) }
  })
  const lit = sky.map((stop) => ({ location: stop.location, light: add(stop.light, linear(nightSky(stop.location))) }))
  const texted = lit.filter((stop) => stop.location <= TEXTED_HEIGHT).map((stop) => luminanceOfLinear(stop.light))
  const brightest = texted.length > 0 ? Math.max(...texted) : 0
  const maxLum = maxLuminance(minimumContrast)
  const dimming = brightest > maxLum ? maxLum / brightest : 1
  return lit
    .map((stop) => ({ location: stop.location, color: encode(saturated(scale(stop.light, dimming))) }))
    .sort((a, b) => a.location - b.location)
}

/** Relative luminance of an sRGB color, as WCAG defines it. */
export function luminance(color: Vec3): number {
  return luminanceOfLinear(linear(color))
}

// MARK: - Night sky and contrast

/**
 * The largest relative luminance that still gives white text `contrast`, with a little room to
 * spare, since raising chroma afterwards can nudge luminance.
 */
function maxLuminance(contrast: number): number {
  return 1.05 / (contrast + 0.1) - 0.05
}

/**
 * Raises the chroma of a linear sRGB color in OKLab, keeping its lightness and hue, backing off
 * until it fits in sRGB.
 */
function saturated(color: Vec3): Vec3 {
  const lab = oklabFromLinear(color)
  let boost = CHROMA_BOOST
  while (boost > 1) {
    const candidate = linearFromOklab(v3(lab[0], lab[1] * boost, lab[2] * boost))
    if (Math.min(...candidate) >= 0 && Math.max(...candidate) <= 1) return candidate
    boost -= 0.05
  }
  return color
}

function nightSky(location: number): Vec3 {
  return add(NIGHT_ZENITH, scale(sub(NIGHT_HORIZON, NIGHT_ZENITH), location))
}

// MARK: - Atmosphere

/**
 * The sky's color looking up at `viewHeight`, where 0 is the horizon and 1 the top of the
 * view, in sRGB.
 */
function skyColor(viewHeight: number, sunAltitude: number): Vec3 {
  const cameraPosition = v3(0, GROUND_RADIUS, 0)
  const sunDirection = normalized(v3(Math.cos(sunAltitude), Math.sin(sunAltitude), 0))
  const focalZ = 1 / Math.tan((FIELD_OF_VIEW_DEGREES * 0.5 * Math.PI) / 180)
  const viewDirection = normalized(v3(0, viewHeight, focalZ))

  let inscattered: Vec3 = splat(0)
  const exitTop = intersectSphere(cameraPosition, viewDirection, TOP_RADIUS)
  if (exitTop !== null && exitTop > 0) {
    const segmentLength = exitTop / SAMPLES
    let distance = segmentLength * 0.5

    const originRadius = length(cameraPosition)
    const isPointingDown = dot(cameraPosition, viewDirection) / originRadius < 0
    const startHeight = originRadius - GROUND_RADIUS
    const startCos = clamp(dot(scale(cameraPosition, 1 / originRadius), viewDirection))
    const cameraToSpace = transmittance(startHeight, Math.acos(Math.abs(startCos)))

    const sunViewAngle = Math.acos(clamp(dot(sunDirection, viewDirection)))
    const phaseRayleigh = rayleighPhase(sunViewAngle)
    const phaseMie = miePhase(sunViewAngle)

    for (let i = 0; i < SAMPLES; i++) {
      const position = add(cameraPosition, scale(viewDirection, distance))
      const radius = length(position)
      const upward = scale(position, 1 / radius)
      const height = radius - GROUND_RADIUS

      const viewAngle = Math.acos(Math.abs(clamp(dot(upward, viewDirection))))
      const sunAngle = Math.acos(clamp(dot(upward, sunDirection)))

      const toSpace = transmittance(height, viewAngle)
      const cameraToSample = isPointingDown ? div(toSpace, cameraToSpace) : div(cameraToSpace, toSpace)
      const toSun = transmittance(height, sunAngle)

      const rayleigh = scale(RAYLEIGH_SCATTER, Math.exp(-height / RAYLEIGH_SCALE_HEIGHT) * phaseRayleigh)
      const mie = MIE_SCATTER * Math.exp(-height / MIE_SCALE_HEIGHT) * phaseMie
      inscattered = add(inscattered, scale(mul(mul(cameraToSample, toSun), add(rayleigh, splat(mie))), segmentLength))
      distance += segmentLength
    }
    inscattered = scale(inscattered, SUN_INTENSITY)
  }

  const toned = aces(sunsetBias(scale(inscattered, EXPOSURE)))
  return clampVec(
    map3(toned, (v) => Math.pow(v, 1 / GAMMA)),
    0,
    1,
  )
}

/**
 * How much light survives the trip from `height` to the top of the atmosphere at `angle` from
 * straight up.
 */
function transmittance(height: number, angle: number): Vec3 {
  const origin = v3(0, GROUND_RADIUS + height, 0)
  const direction = v3(Math.sin(angle), Math.cos(angle), 0)
  const distance = intersectSphere(origin, direction, TOP_RADIUS)
  if (distance === null || distance === 0) return splat(1)

  const segmentLength = distance / SAMPLES
  let step = 0.5 * segmentLength
  let rayleighDepth = 0
  let mieDepth = 0
  let ozoneDepth = 0
  for (let i = 0; i < SAMPLES; i++) {
    const sampleHeight = length(add(origin, scale(direction, step))) - GROUND_RADIUS
    rayleighDepth += Math.exp(-sampleHeight / RAYLEIGH_SCALE_HEIGHT) * segmentLength
    // A triangular ozone layer, centered at 25 km and 30 km wide.
    ozoneDepth += (1 - Math.min(Math.abs(sampleHeight - 25e3) / 15e3, 1)) * segmentLength
    mieDepth += Math.exp(-sampleHeight / MIE_SCALE_HEIGHT) * segmentLength
    step += segmentLength
  }

  const opticalDepth = add(
    add(scale(RAYLEIGH_SCATTER, rayleighDepth), splat(MIE_ABSORB * mieDepth)),
    scale(OZONE_ABSORB, ozoneDepth),
  )
  return map3(opticalDepth, (v) => Math.exp(-v))
}

function rayleighPhase(angle: number): number {
  return (3 * (1 + Math.cos(angle) ** 2)) / (16 * Math.PI)
}

function miePhase(angle: number): number {
  const anisotropy = 0.8
  const numerator = (1 - anisotropy ** 2) * (1 + Math.cos(angle) ** 2)
  const denominator = (2 + anisotropy ** 2) * Math.pow(1 + anisotropy ** 2 - 2 * anisotropy * Math.cos(angle), 1.5)
  return (3 / (8 * Math.PI)) * (numerator / denominator)
}

/**
 * From "Intersecting Ray or Segment Against Sphere" in Real-Time Collision Detection, with the
 * sphere at the origin. When the ray starts inside, it's the far intersection.
 */
function intersectSphere(origin: Vec3, direction: Vec3, radius: number): number | null {
  const projection = dot(origin, direction)
  const offset = dot(origin, origin) - radius * radius
  const discriminant = projection * projection - offset
  if (discriminant < 0) return null
  const near = -projection - Math.sqrt(discriminant)
  return near < 0 ? -projection + Math.sqrt(discriminant) : near
}

// MARK: - Post-processing

/** Krzysztof Narkowicz's fit of the ACES filmic tone curve. */
function aces(color: Vec3): Vec3 {
  return clampVec(
    map3(color, (c) => (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14)),
    0,
    1,
  )
}

/** Warms the darker parts of the sky, near the horizon and at twilight, more than midday. */
function sunsetBias(color: Vec3): Vec3 {
  const lightness = 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2]
  const weight = SUNSET_BIAS_STRENGTH / (1 + 2 * lightness)
  const boost = v3(1 + 0.5 * weight, 1 - 0.5 * weight, 1 + weight)
  return clampVec(mul(color, boost), 0, Infinity)
}

// MARK: - Color space

function luminanceOfLinear(color: Vec3): number {
  return 0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2]
}

function linear(color: Vec3): Vec3 {
  return map3(color, (value) => (value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)))
}

function oklabFromLinear(color: Vec3): Vec3 {
  const long = Math.cbrt(0.4122214708 * color[0] + 0.5363325363 * color[1] + 0.0514459929 * color[2])
  const medium = Math.cbrt(0.2119034982 * color[0] + 0.6806995451 * color[1] + 0.1073969566 * color[2])
  const short = Math.cbrt(0.0883024619 * color[0] + 0.2817188376 * color[1] + 0.6299787005 * color[2])
  return v3(
    0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
    0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short,
  )
}

function linearFromOklab(lab: Vec3): Vec3 {
  const long = (lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2]) ** 3
  const medium = (lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2]) ** 3
  const short = (lab[0] - 0.0894841775 * lab[1] - 1.291485548 * lab[2]) ** 3
  return v3(
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  )
}

function encode(color: Vec3): Vec3 {
  return map3(color, (raw) => {
    const value = Math.min(Math.max(raw, 0), 1)
    return value <= 0.0031308 ? value * 12.92 : 1.055 * Math.pow(value, 1 / 2.4) - 0.055
  })
}

/** `#rrggbb` for an sRGB color in 0...1. */
export function toHex(color: Vec3): string {
  return `#${color.map((c) => Math.round(Math.min(Math.max(c, 0), 1) * 255).toString(16).padStart(2, "0")).join("")}`
}

// MARK: - Web (SkyBackgroundView.sky(at:))

/**
 * The sky's stops at `date`, top to bottom. Without a coordinate it's approximated from the
 * browser's time zone, as the background does. For debugging.
 */
export function skyStopsAt(
  date: Date,
  latitude?: number,
  longitude?: number,
  minimumContrast: number = STANDARD_CONTRAST,
): SkyStop[] {
  const coordinate =
    latitude != null && longitude != null ? { latitude, longitude } : SolarPosition.approximateCoordinate(date)
  return skyStops(SolarPosition.altitude(date, coordinate), minimumContrast)
}

/** The stops as a CSS `linear-gradient`, top to bottom. Hex stops interpolate in sRGB by default, as the Swift `LinearGradient` does. */
export function skyGradient(stops: SkyStop[]): string {
  const list = stops.map((stop) => `${toHex(stop.color)} ${+(stop.location * 100).toFixed(3)}%`).join(", ")
  return `linear-gradient(to bottom, ${list})`
}
