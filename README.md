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
