# 6.4.0

- Use local RAMSES registry keys and device associations to identify renamed sensors. Keep manual overrides and show selected IDs, units and warnings in the editor.
- Prefer measured filter percentage. Combine a manually selected days sensor with the matching percentage when available.
- Larger filter bar with adjustable width, height, position and threshold colors.

# 6.3.0

- Position and hide individual readings and headings in the Dutch and English visual editor.
- Choose flow units, decimal precision, animation settings and temperature colors.
- Show a calculated temperature efficiency when no dedicated sensor is configured.
- Add a filter percentage bar and unit mismatch warnings.
- Include an optional Home Assistant update notification automation in examples.

# 6.2.0

- Installation examples use automatic detection without a fixed device ID. The editor saves a unit only when selected manually. Existing device_id settings remain supported.
- Translucent label background (#00885555) with text shadow.
- Temperature stops at 4, 8, 12, 16, 20, 21 and 23 °C.
- Remove explicit labels.background and temperature_colors overrides to adopt the new defaults.

# 6.1.1

- Correct Dutch sensor labels in the visual editor. Existing saved settings are preserved.
- For affected configurations, expand Sensoren and select Herstel oude Nederlandse sensorkoppelingen. Review the preview before saving.
- Detect numeric sensor groups without fan_ and support _temp, fan_mode and remaining_mins.

# 6.1.0

- Embedded Orcon photo aligned with the airflow paths. No separate image download required.
- Default animation speed factor of 1.5 and transparent card backgrounds in both themes.
- Existing overrides remain active. Remove image, dark_mode_image, background and animation.speed_factor to use the new defaults.

# 6.0.0

- Standalone Marketplace module with an original schematic and optional local images.
- Visual editor, automatic grouping by entity ID and separate overrides per card.
- Dutch and English labels, independent flow animations, temperature gradients and bypass routing.
- New custom element name for side-by-side migration from v5.
