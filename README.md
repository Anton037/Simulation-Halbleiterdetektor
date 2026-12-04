# Simulation Halbleiterdetektor

Interaktive Simulation eines Silizium-Halbleiterdetektors für den Physik-Leistungskurs (Jahrgang 13).

**Online ansehen:** https://anton037.github.io/Simulation-Halbleiterdetektor/
(oder `index.html` lokal im Browser öffnen, es wird keine Installation benötigt)

## Seiten

| Seite | Inhalt |
|---|---|
| `index.html` | **Einfache Simulation**: p⁺n-Diode, Sperrschicht, Spannungsregler (Sperr-/Durchlassrichtung), α- und β⁻-Teilchen, Paare, Impulshöhe |
| `praesentation.html` | **Präsentation** mit 7 Folien (Pfeiltasten), die Simulation ist auf jeder Folie passend voreingestellt |
| `experte.html` | Expertenansicht mit Oszilloskop, Pulshöhenspektrum, Schwelle, Zählrate und Zeitlupe |

Dateien: `js/simulation.js` (einfache Ansicht), `js/experte.js` (Expertenansicht), `css/style.css`.

## Modell und Vereinfachungen

Silizium (ε_r = 11,7), Detektordicke 300 µm, p⁺n-Übergang mit N_D = 1,5·10¹² cm⁻³ (N_A ≫ N_D), Diffusionsspannung 0,6 V, 3,6 eV pro Elektron-Loch-Paar. Driftgeschwindigkeit aus Beweglichkeit mit Sättigung, Signal über Influenz (Satz von Ramo).

Vereinfacht: p⁺-Schicht vergrößert gezeichnet und ohne Energieverlust, ein Punkt steht für viele Ladungsträger, verkürzte Lebensdauer in der neutralen Schicht, Zeitlupe, keine Energieverluste vor dem Detektor, keine γ-Strahlung.
