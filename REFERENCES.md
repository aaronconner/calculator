# Calculator Studio: calculation references (v0.3.5)

## Alcohol by volume — Balling/Hall

Primary mathematical formulation:

- Michael L. Hall, *Brew by the Numbers: Add Up What's in Your Beer*, Zymurgy, Summer 1995. Scanned original: https://www.homebrewersassociation.org/attachments/0000/2497/Math_in_Mash_SummerZym95.pdf
- Michael L. Hall's 5 September 1995 explanation, quoted in Homebrew Digest (1999): https://hbd.org/hbd/archive/2969.html
- Independent overview of the real-extract method: https://www.fermcalc.com/fermcalc_alcohol.html

Formula, where OE and AE are in °Plato and FG is specific gravity:

- q = 0.22 + 0.001 · OE
- RE = (q · OE + AE) / (1 + q)
- ABW = (OE - RE) / (2.0665 - 0.010665 · OE)
- ABV = ABW · FG / 0.794

Our SG↔°Plato conversion is the commonly used cubic approximation:

- °P = -616.868 + 1111.14 SG - 630.272 SG² + 135.997 SG³
- Brewer's Friend technical discussion, including the later clarification that ASBC published the tables, not the specific polynomial: https://www.brewersfriend.com/2012/10/31/on-the-relationship-between-plato-and-specific-gravity/
- Brew Your Own attributes the polynomial to Greg Noonan's *New Brewing Lager Beer* (1996): https://byo.com/articles/calibrate-your-hydrometer-and-fermenter-techniques/

Why only one conversion? Hall's own SG-to-Plato polynomial was fitted over SG 1.000–1.144 (0–33 °P), per the original Zymurgy article. Our high-gravity historical example OG 1.148 exceeds that range. This is not a claim that the retained cubic is exact, or validated for arbitrarily high gravity.

**Approximation boundary treatment:** The cubic outputs approximately -0.003 °P at SG 1.000. `sgToPlato()` clamps only this tiny negative polynomial artifact for SG >= 1.000, honoring the 1.000 SG = 0 °P physical reference. Numerical inversion honors that point. This is a documented boundary correction, not a change to the published coefficients.

**Measurement convention:** The final sample is treated as a hydrometer/density-based apparent extract; uncorrected refractometer readings from fermented beverage are not interchangeable. If only OE and AE are supplied, FG is reconstructed by numerically inverting the same SG-to-Plato fit.

## Length — exact SI conversion

- NIST: International inch = exactly 25.4 mm, https://www.nist.gov/pml/owm/si-units-length
- 1 ft = 12 in = 0.3048 m; all other length conversions derive from SI decimal prefixes.

## Verification status

- Unit tests use fixed reference coefficients and reference examples from the previous calculator, plus the new near-water boundary.
- Browser tests verify editing, modes, errors, navigation, responsive width and bidirectional length entry.
- Formal empirical validation against laboratory alcohol measurements and cross-temperature corrections remains out of scope.
- Test expectations are not independent proof of the physical accuracy of the Balling model.


## v0.3.3: Negative apparent extract

A final beer density lower than water can lead to negative **apparent** extract in sucrose-equivalent °Plato. It does NOT imply negative dissolved solids or real extract. Negative original extract is rejected, while negative final apparent extract is accepted within the SG conversion's computational range (0.900–1.300). Reference: https://www.mebak.org/en/methode/b-590-09-900/apparent-extract/3151 and https://www.beerandbrewing.com/dictionary/ewOeMFnY4x. The chosen SG↔°Plato cubic is an approximation; physical accuracy at very low or very high SG has not been independently established.

## v0.3.4: Fraction display and error reporting

Only **inch outputs** are displayed as reduced mixed fractions, rounded to the nearest 1/32 inch. Feet and metric output remain decimal even in Fraction mode. Halfway values round away from zero. Fractional outputs that differ from the authoritative measurement receive an adjacent `≈` annotation, outside the editable input string. In the details view, absolute differences are reported in inches and millimeters (1 inch = exactly 25.4 mm). The maximum display difference is 1/64 inch, or 0.396875 mm.

Rounding and fractional quantization are presentation operations only. Unit conversion and error calculations use the most recently user-entered measurement, not the rounded value shown in the opposite field. Fractional and mixed-number desktop text inputs (e.g., `3/8`, `1 1/4`) are supported; a dedicated mobile fraction input interface is deferred.

As with any finite-precision JavaScript implementation, reported very small decimal residues are formatted for display; see `fractionalInchesProjection()` and `fmtDifference()` for documented rounding choices.


## v0.3.5: Signed fractional offset

The converter defines a signed **fraction offset** as the 1/32-inch quantized
representation minus the authoritative, unrounded length, in inches.
The millimeter offset is exactly the same displacement times 25.4.
A negative offset means a cut to the displayed fraction would be shorter than
the actual measurement; positive means longer. Exact matches report 0.

The Conversion details panel keeps the five reference values in this order:
Millimeters, Inches (decimal), Inches (fraction), Fraction offset (metric then
imperial), Fraction resolution. All five are present in either Decimal or
Fraction display mode when a valid value is entered. Changing modes does not
change the expanded/collapsed state or the source measurement.
