/** ASCII or fullwidth colon (some exports use U+FF1A) */
const COL = '(?:\uFF1A|:)'

/** Android — 12/24h, optional seconds; optional space before AM/PM */
export const ANDROID_REGEX = new RegExp(
  `^(\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}),\\s*(\\d{1,2}:\\d{2}(?::\\d{2})?(?:\\s?[AP]M)?)\\s-\\s(.*?)${COL}\\s*([\\s\\S]*)$`,
  'i',
)

/** iOS — brackets, seconds, 12h; optional space after comma; optional space before AM/PM */
export const IOS_REGEX = new RegExp(
  `^\\[(\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}),\\s*(\\d{1,2}:\\d{2}:\\d{2}\\s?[AP]M)\\]\\s*(.*?)${COL}\\s*([\\s\\S]*)$`,
  'i',
)

/** System — iOS */
export const IOS_SYSTEM_REGEX = new RegExp(
  `^\\[(\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}),\\s*(\\d{1,2}:\\d{2}:\\d{2}\\s?[AP]M)\\]\\s*(.+)$`,
  'i',
)

/** iOS — brackets, optional seconds, 24-hour (no AM/PM) */
export const IOS_REGEX_24H = new RegExp(
  `^\\[(\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}),\\s*(\\d{1,2}:\\d{2}(?::\\d{2})?)\\]\\s*(.*?)${COL}\\s*([\\s\\S]*)$`,
  'i',
)

/** System — iOS, 24-hour */
export const IOS_SYSTEM_REGEX_24H = new RegExp(
  `^\\[(\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}),\\s*(\\d{1,2}:\\d{2}(?::\\d{2})?)\\]\\s*(.+)$`,
  'i',
)

/** System — Android */
export const ANDROID_SYSTEM_REGEX =
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AP]M)?)\s-\s(.+)$/i
