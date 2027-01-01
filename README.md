# Orcon Ventilation Card

A Home Assistant dashboard card for heat recovery ventilation. Follow supply and exhaust airflow, see temperature changes across the heat exchanger and watch the bypass open. English and Dutch. Independent community project. [Nederlandse handleiding](NEDERLANDS.md)

![Ventilation card with sample readings](images/preview.png)

## Install

[![Open Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Guus73&repository=orcon-ventilation-card&category=plugin)
In Home Assistant 2026.11 or later, sign in as an administrator. Open **Settings → Marketplace → Add from link**, connect GitHub when prompted and paste this repository's URL. Choose **Dashboard** if asked, then install and reload the browser. If you manage resources in YAML, add the module URL shown during installation.

On older installations add this GitHub URL as a custom Dashboard repository in HACS. For manual installation copy [the module](dist/orcon-ventilation-card.js) to /config/www/ and add /local/orcon-ventilation-card.js as a JavaScript module under Dashboard resources. Use only one installation method.

## Add a card

Choose **Orcon Ventilation Card** in the card picker or use

```yaml
type: custom:orcon-ventilation-card
```

This card reads existing entities. It does not pair with hardware. A single matching unit is detected automatically. If multiple units exist, choose one in the visual editor. Only a manual choice saves the optional unit setting. For renamed entities use the Sensors section or map them individually.

```yaml
type: custom:orcon-ventilation-card
entities:
  indoor_temperature: sensor.room_temperature
  outdoor_temperature: sensor.fresh_air
  supply_temperature: sensor.supply_temperature
  exhaust_temperature: sensor.exhaust_temperature
  supply_flow: sensor.supply_flow
  exhaust_flow: sensor.exhaust_flow
  bypass_position: binary_sensor.bypass_open
```

## Settings

See [advanced YAML](examples/advanced.yaml). The default label background is `#00885555`. The seven color stops are 4, 8, 12, 16, 20, 21 and 23 °C. Settings are optional and scoped to each card.

- language accepts auto, en or nl. Unmapped optional badges stay hidden. Set an entity to null in YAML to disable detection for that field. Tap a badge for more information.
- Further entity keys are indoor_humidity, outdoor_humidity, supply_fan_speed, exhaust_fan_speed, fan_info, bypass_mode, filter_remaining and remaining_time. Map es_ventilatie_vermogen (power), ventilatie_reden (demand), orcon_optiair_efficiency and air_quality_monitor_voc manually.
- Each animated stream needs a positive flow. Default units are m³/h. L/s, L/min, m³/s and CFM are converted. Animation duration in seconds equals 100 divided by flow and speed_factor, clamped to min_duration and max_duration. The default speed_factor is 1.5. Use positive values. Reduced motion is respected.
- temperature_colors interpolates hex colors in °C. Fahrenheit readings are converted. Missing temperatures are gray. With an open bypass (on), both streams retain their inlet colors. Without a bypass entity or with bypass.enabled false, the normal exchanger is shown. An unavailable mapped valve hides airflow.
- background accepts one CSS color or light and dark colors, including transparent. labels controls badge colors, text size and rounding. Both themes default to transparent. The Orcon photo is embedded in the module and aligned with the airflow paths. To override the photo, set image and optionally dark_mode_image to square local image URLs such as /local/orcon.png. Use a photo you may use. A photo embedded in a v5 script is not automatically transferred.

## Upgrade from v5

Keep your old configuration as a backup. Change the type to custom:orcon-ventilation-card. Existing entity mappings can stay. Remove the earlier manual resource once all old cards have been migrated.

## Development

The readable module in dist is the source. No build step or external runtime dependencies. Run node --check dist/orcon-ventilation-card.js and python tests/browser.py with Playwright and Chromium installed. Tests simulate Home Assistant states. Report issues with your Home Assistant version and anonymized entity names and units.

[MIT license](LICENSE) · [Changes](CHANGELOG.md)

## Display and sensor settings in 6.3

- In Labels and positions, choose any of the 19 readings or four headings. X and Y locate the center as percentages from the left and top. Check the preview for overlaps. Reset restores one label. Hiding a label keeps its sensor active. Use positions with a sensor key or indoor, outdoor, supply, exhaust. See [advanced settings](examples/advanced.yaml).
- Set flow_unit to auto, L/s or m³/h and decimals to 0–3 or omit it for automatic formatting. The editor flags missing entities and unexpected measurement units. Unknown roles with identical units may still be confused.
- Without an explicit efficiency sensor, the estimated supply temperature efficiency is 100 × (supply − outdoor) / (indoor − outdoor). It is hidden for missing temperatures, active or unknown bypass, a difference under 2 °C, invalid or stopped mapped airflow and results outside 0–100%. No bypass sensor assumes normal operation. Set efficiency to false to disable calculation.
- The filter_bar option displays remaining filter life for percentages. Red up to 5%, orange through 20%, yellow below 50%, otherwise green.
- The visual editor includes animation settings, color pickers for temperature stops and label styling. [Optional update notification](examples/update-notification.yaml) requires your Marketplace update entity in both triggers.

## RAMSES discovery and filter life (6.4)

The card requests RAMSES sensor registry details from your local Home Assistant and uses device addresses and measurement keys where available, including for renamed entities. Otherwise it falls back to known ID patterns and units. Review the resolved IDs and warnings in Sensors. Explicit settings take precedence. Clear an override to restore detection. External sensors may still require manual mapping.

Filter life uses a real percentage. For a combined reading map filter_remaining to days and filter_percent to the percentage under entities. The card also looks for a matching percentage on the same unit. Days alone never generate an estimated percentage. Adjust filter_style width (card %), height (px capped at 2% of card width) and colors in Filter bar. Use Labels and positions to move Filter.
