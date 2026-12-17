# Mobile Design System

Implements SRS section 6.1 (DS-01 to DS-04) with an international editorial tourism direction (**Warm Highland Teal & Terracotta**). Code: `apps/mobile/src/theme` and `apps/mobile/src/components`.

## Principles

1. **Warm Highland Teal leads.** Primary actions, active states and links use deep highland emerald-teal `#0B6B60` over warm ivory sand `#FAF7F2` and crisp white `#FFFFFF` cards. Lalibela terracotta `#D4552B` and sunlit gold `#E69B19` provide warm editorial accents.
2. **Words carry meaning, colour supports it.** Every status shows a text label (DS-02).
3. **Never imply a booking is confirmed.** `PENDING` reads "Pending review" with the note that nothing is reserved and no payment is needed.
4. **Photo-first editorial travel aesthetic.** Rounded imagery, floating frosted rating/region badges, generous whitespace and subtle layered shadows.
5. **Ready for dark mode** from day one with deep volcanic obsidian-teal surfaces and luminous lagoon-teal accents.
6. **Built for real conditions:** one font family, 48 dp touch targets, 200% text scaling, borders alongside shadows so cards survive low-quality screens.

## Colour tokens (light)

| Token                                         | Value                                 | Use                                        | Contrast       |
| --------------------------------------------- | ------------------------------------- | ------------------------------------------ | -------------- |
| primary                                       | #0B6B60                               | Buttons, links, active tab                 | 6.2:1 on white |
| primaryPressed                                | #084F47                               | Pressed state                              | 9.5:1          |
| primarySoft / primaryOnSoft                   | #E6F3F1 / #084F47                     | Selected chips, soft fills                 | 8.4:1          |
| heroBg / heroText                             | #0A4640 / #FAF7F2                     | Editorial hero banners                     | 10.6:1         |
| accent                                        | #D4552B                               | Hearts, decorative accents, highlights     | 4.5:1          |
| accentText                                    | #A83B17                               | Terracotta as readable text                | 6.4:1          |
| highlight / highlightText                     | #E69B19 / #4A2D00                     | Sunlit gold fills & ratings                | 5.0:1          |
| danger / dangerText                           | #B4281B / #9E2115                     | Delete, errors                             | 6.3:1 / 7.4:1  |
| text / textMuted                              | #172220 / #55615C                     | Body / secondary                           | 15.8:1 / 6.2:1 |
| background / surface / surfaceRaised / border | #FAF7F2 / #FFFFFF / #F3EDE3 / #E5DDD0 | Warm editorial layout                      |                |
| admin navy                                    | #1A365D                               | Admin only; also mobile "Completed" status | 12:1           |

Status pairs (`colors.status.*`): Pending (sunlit gold), Confirmed (highland teal), Declined (crimson), Cancelled and Expired (warm stone), Completed (navy). A unit test (`colors.spec.ts`) fails CI if any text pair drops below WCAG AA in light or dark.

## Typography

Plus Jakarta Sans for Latin text; Noto Sans Ethiopic as the Ge'ez fallback. Scale: display 32/40, title 25/32, heading 20/27, subheading 16/23, body 15/23, label 13/19, caption 13/18, overline 11/16 uppercase. Always use `<Text variant>`; it caps font scaling at 200%.

## Layout

4pt grid (`xs 4, sm 8, md 12, lg 16, xl 24, xxl 32`). Radius: sm 10 controls, md 16 cards and inputs, lg 24 hero banners and sheets, xl 28 large containers, full for pills. Screen padding 16. Minimum touch target 48 dp. Motion 120/200/320 ms, only in response to user action; honour reduce-motion.

## Components

| Component         | Notes                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `Text`            | Variants (including `overline`), theme colours, font scaling                                          |
| `Button`          | primary, secondary, ghost, danger; subtle elevation on primary; loading disables double submit; 48 dp |
| `Card`            | Warm elevated surface with crisp border; pressable scale/tint variant                                 |
| `DestinationCard` | Editorial `large` hero card with floating frosted rating & region pills, plus refined `row` card      |
| `ServiceCard`     | Editorial service card with category pill, verified badge, and highlighted pricing                    |
| `StatusBadge`     | Booking status pill with dot indicator and accessible label                                           |
| `TextField`       | Warm surface input, visible label, error and hint, brand focus ring                                   |
| `StateView`       | Icon-illustrated loading, empty, error, offline in one component (GR-4)                               |

## Rules

- No hex values in screens or components; ESLint blocks them outside `src/theme`.
- All copy comes from `src/i18n/en.ts`.
- Write button labels as actions ("Send booking request"), errors as what happened plus how to fix it, empty states as the next action.
- Before building a screen, apply DS-04: tokens used, status labels present, no confirmation wording for PENDING, all four states designed.
