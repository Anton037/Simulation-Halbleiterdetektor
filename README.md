# Simulation Halbleiterdetektor

Interaktive Simulation eines Silizium-Halbleiterdetektors für den Physik-Leistungskurs (Jahrgang 13).

**Online ansehen:** https://anton037.github.io/Simulation-Halbleiterdetektor/
(oder `index.html` lokal im Browser öffnen, es wird keine Installation benötigt)

## Inhalte

- **p⁺n-Übergang:** dünne p⁺-Schicht auf n-Silizium, ortsfeste Ionen und freie Ladungsträger, Raumladungszone wächst in die n-Schicht, elektrisches Feld
- **Sperrrichtung / Durchlassrichtung:** Schieberegler für die Spannung, die Breite der Raumladungszone wächst mit √U (voll verarmt ab ca. 104 V), Diodenstrom nach der Shockley-Gleichung
- **α-Teilchen** (Am-241, 5,49 MeV): Reichweite ca. 28 µm, Bragg-Peak, ca. 1,5·10⁶ Elektron-Loch-Paare
- **β⁻-Teilchen:** dünne, gestreute Spur durch den ganzen Detektor, ca. 80–110 Paare pro µm (Landau-Verteilung)
- **Ladungstrennung:** Drift im Feld (Elektronen zur n-Seite, Löcher zur p-Seite), Diffusion und Rekombination in den neutralen Schichten
- **Messung:** Oszilloskop mit Strom- und Ladungsimpuls, Pulshöhenspektrum mit Schwelle und Zähler
- **Erklärtexte** (Info-Knopf „i“) und Versuchsvorschläge (Knopf „⁝⁝“) als Info-Fenster mit Formeln

## Bedienung

Der Aufbau orientiert sich an den Simulationen von physik.gym-wst.de: links eine einklappbare Steuerleiste mit farbigen Abschnitten (Regler mit Zahlenfeld, Schalter „Simulation an/aus“, „Alles zurücksetzen“), rechts Detektor, Oszilloskop und Spektrum. Der Info-Knopf im Detektor blendet die aktuellen Messwerte (W, E_max, U_V, I) ein.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Seite, Bedienelemente, Info-Fenster (Formeln mit KaTeX) |
| `css/style.css` | Gestaltung |
| `js/simulation.js` | physikalisches Modell, Animation, Oszilloskop und Spektrum |

## Modell und Vereinfachungen

Silizium (ε_r = 11,7), Detektordicke 300 µm, p⁺n-Übergang mit N_D = 1,5·10¹² cm⁻³ (N_A ≫ N_D), Diffusionsspannung 0,6 V, 3,6 eV pro Elektron-Loch-Paar. Driftgeschwindigkeit aus Beweglichkeit mit Sättigung, Signal über Influenz (Satz von Ramo).

Vereinfacht: p⁺-Schicht vergrößert gezeichnet und ohne Energieverlust, ein Punkt steht für viele Ladungsträger, verkürzte Lebensdauer in der neutralen Schicht, Zeitlupe, keine Energieverluste vor dem Detektor, keine γ-Strahlung.
