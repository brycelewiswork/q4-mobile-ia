// Port of `mobile/Screens/MyShift/Components/SolarPosition.swift`.

/** A latitude/longitude pair in degrees (CLLocationCoordinate2D). */
export type Coordinate = { latitude: number; longitude: number }

const JULIAN_1970 = 2_440_588.0
const JULIAN_2000 = 2_451_545.0
const radians = (degrees: number) => (degrees * Math.PI) / 180
const OBLIQUITY = radians(23.4397)

/**
 * Where the sun is in the sky, using the same low-precision formulas as SunCalc
 * (https://github.com/mourner/suncalc). They're accurate to a fraction of a degree, which is far
 * more than a background needs.
 */
export const SolarPosition = {
  /** The sun's height above the horizon at `coordinate`, in radians. Negative once it has set. */
  altitude(date: Date, coordinate: Coordinate): number {
    const days = date.getTime() / 1000 / 86_400 - 0.5 + JULIAN_1970 - JULIAN_2000
    const latitude = radians(coordinate.latitude)
    const westLongitude = radians(-coordinate.longitude)

    const meanAnomaly = radians(357.5291 + 0.98560028 * days)
    const center = radians(
      1.9148 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly) + 0.0003 * Math.sin(3 * meanAnomaly),
    )
    const eclipticLongitude = meanAnomaly + center + radians(102.9372) + Math.PI

    const declination = Math.asin(Math.sin(OBLIQUITY) * Math.sin(eclipticLongitude))
    const rightAscension = Math.atan2(Math.sin(eclipticLongitude) * Math.cos(OBLIQUITY), Math.cos(eclipticLongitude))
    const siderealTime = radians(280.16 + 360.9856235 * days) - westLongitude
    const hourAngle = siderealTime - rightAscension

    return Math.asin(
      Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle),
    )
  },

  /**
   * A stand-in for when the location isn't known: the middle of the time zone, at a latitude
   * most of the employees work near. Close enough to get sunrise and sunset about right.
   *
   * Web: uses the browser's time zone. JS has no `daylightSavingTimeOffset`, so the standard offset
   * is taken as the smaller of the January and July UTC offsets of `date`'s year (DST always
   * moves clocks forward).
   */
  approximateCoordinate(date: Date): Coordinate {
    const year = date.getFullYear()
    // getTimezoneOffset is minutes *behind* UTC, so the standard (non-DST) one is the larger.
    const standardMinutesBehind = Math.max(
      new Date(year, 0, 1).getTimezoneOffset(),
      new Date(year, 6, 1).getTimezoneOffset(),
    )
    const standardOffsetSeconds = -standardMinutesBehind * 60
    return { latitude: 37, longitude: (standardOffsetSeconds / 3_600) * 15 }
  },
}
