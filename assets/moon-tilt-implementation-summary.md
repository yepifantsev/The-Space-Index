# Moon bright-limb orientation

The Moon panel estimates the direction of the Moon's illuminated limb for the
configured observing location and time. The project's installed
`astronomy-engine` 2.1.19 supplies the positions needed for the calculation,
but does not directly export bright-limb or parallactic-angle functions. The
calculations are implemented in
[`moon-timeline.formatter.js`](../src/formatters/moon-timeline.formatter.js);
the emoji rotation is applied in
[`MoonTimelinePanel.vue`](../src/components/panels/MoonTimelinePanel.vue).

## Angles

For an observer at latitude φ and longitude, the formatter creates an
`Astronomy.Observer` at height 0 meters. It obtains topocentric Sun and Moon
equatorial coordinates of date using `Astronomy.Equator`, with aberration
enabled, and the Moon's local hour angle using `Astronomy.HourAngle`.

Right ascension α and hour angle H are returned in hours; declination δ and
latitude φ are in degrees. The code converts them to radians before evaluating
the trigonometric functions. `atan2` below takes the numerator first.

### Bright-limb position angle (χ)

The position angle of the illuminated midpoint is measured eastward from
celestial north at the Moon:

```text
χ = atan2(
  cos(δ_sun) sin(α_sun - α_moon),
  sin(δ_sun) cos(δ_moon)
    - cos(δ_sun) sin(δ_moon) cos(α_sun - α_moon)
)
```

`calculateBrightLimbAngle` returns χ in degrees, normalized to [0°, 360°).

### Parallactic angle (q)

The parallactic angle relates celestial north to the observer's local vertical
at the Moon:

```text
q = atan2(
  sin(H),
  tan(φ) cos(δ_moon) - sin(δ_moon) cos(H)
)
```

`calculateParallacticAngle` returns q in degrees from `atan2`, in the range
[-180°, 180°].

### Bright-limb direction relative to the local vertical (θ)

```text
θ = χ - q
```

`calculateMoonLimbTilt` normalizes θ to [-180°, 180°] and returns
`brightLimbPositionAngle`, `parallacticAngle`, and
`tiltRelativeToHorizon`, rounded to one decimal place. Despite the last
property's name, θ is the **direction of the bright-limb midpoint measured
from the local zenith**, not a CSS rotation measured from the emoji's original
orientation.

## Applying the angle to the emoji

The standard waxing emoji used by the panel start with their bright side on
the right; the waning emoji start with it on the left. The astronomical angle
increases eastward from the zenith, whereas a positive CSS rotation turns
clockwise on the screen. The panel accounts for both the starting side and the
opposite screen direction:

```text
waxing: CSS rotation = -90° - θ
waning: CSS rotation =  90° - θ
```

These are equivalent modulo 360° to any rotation with the same final
orientation. The panel uses zero rotation for the new and full Moon glyphs,
an unrecognized glyph, or a non-finite tilt. The inline `transform` is bound
through a Vue computed property, with `transform-origin: center`.

The panel calls `calculateLiveMoon` on mount and every 60 seconds when the
source has finite latitude and longitude. Its reactive style updates when
the calculated value changes. If live location data is unavailable, the panel
uses the source data; without a usable tilt, the glyph remains unrotated.

## Worked example

For New York (40.7128° N, 74.0060° W) at 2026-11-27 12:00 UTC, the current
implementation produces:

| Value | Result |
| --- | --- |
| Phase glyph | Waning Gibbous 🌖 |
| Illumination | 88% |
| Bright-limb position angle χ | 93.5° |
| Parallactic angle q | 56.5° |
| Bright-limb direction θ | 37.0° |
| CSS rotation | 90° − 37.0° = 53.0° |
| Previous primary phase | Full Moon, 2026-11-24 14:54 UTC |
| Next primary phase | Last Quarter, 2026-12-01 06:09 UTC |

The example's displayed angles are rounded; the formatter calculates θ from
the unrounded angles before rounding the result.

## Limitations and tests

- The emoji are discrete phase illustrations, not a continuously rendered
  lunar disk. Their artwork and appearance depend on the platform and font.
  The rotation aligns the assumed bright side, not individual surface features.
- The angle calculations use the unrefracted equatorial positions and an
  observer height of zero; they are not a correction for atmospheric
  distortion or local terrain.
- The bright-limb direction can be poorly defined near exact alignment of
  the Sun and Moon, and the local vertical direction is undefined at the
  zenith. The current implementation does not explicitly flag these cases.
- [`moon.test.js`](../tests/moon.test.js) covers the angle calculations and
  live data. [`panel-matrix.spec.js`](../tests/vue/panel-matrix.spec.js)
  checks fixed-time waxing and waning rotations, a southern-hemisphere
  case, fallback behavior, and live updates.

## References

- [Astronomy Engine discussion: Moon parallactic, position, and zenith angles](https://github.com/cosinekitty/astronomy/discussions/322)
- [MDN: CSS `transform`](https://developer.mozilla.org/en-US/docs/Web/CSS/transform)
- [Vue: computed properties](https://vuejs.org/guide/essentials/computed.html)
