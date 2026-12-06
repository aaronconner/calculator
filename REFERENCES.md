# Calculator Studio: calculation references (v0.3.1 review)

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
