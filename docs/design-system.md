# Mobile Design System

Implements SRS section 6.1 (DS-01 to DS-04) from the approved design sheet. Code: `apps/mobile/src/theme` and `apps/mobile/src/components`.

## Principles
1. **Green leads.** Primary actions, active states and links use green `#0F723A`. Orange and amber are accents, not text colours.
2. **Words carry meaning, colour supports it.** Every status shows a text label (DS-02).
3. **Never imply a booking is confirmed.** `PENDING` reads "Pending review" with the note that nothing is reserved and no payment is needed.
4. **Ready for dark mode** from day one; the toggle ships later (P2).
5. **Built for real conditions:** one font family, 48 dp touch targets, 200% text scaling, borders that survive low-quality screens.

## Colour tokens (light)
| Token | Value | Use | Contrast |
|---|---|---|---|
| primary | #0F723A | Buttons, links, active tab | 6.0:1 on white |
| primaryPressed | #094B27 | Pressed state | 10.3:1 |
| primarySoft / primaryOnSoft | #E9F4ED / #094B27 | Selected chips, soft fills | 9.1:1 |
| accent | #E05320 | Icons, large display accents only | 3.9:1 |
| accentText | #A93A12 | Orange as readable text | 6.4:1 |
| highlight / highlightText | #F5A623 / #5A3A00 | Amber fills with dark text | 5.1:1 |
| danger | #9C2B0E | Delete, errors | 7.6:1 |
| text / textMuted | #14201A / #4B5B52 | Body / secondary | 15.7:1 / 7.2:1 |
| background / surface / border | #F6F8F6 / #FFFFFF / #DCE3DE | Layout | |
| admin navy | #1A365D | Admin only; also mobile "Completed" status | 12:1 |

Status pairs (`colors.status.*`): Pending (amber), Confirmed (green), Declined (red), Cancelled and Expired (gray), Completed (navy). A unit test (`colors.spec.ts`) fails CI if any text pair drops below WCAG AA in light or dark.

## Typography
Plus Jakarta Sans for Latin text; Noto Sans Ethiopic as the Ge'ez fallback. Scale: display 30/38, title 24/32, heading 20/28, subheading 16/24, body 16/24, label 14/20, caption 13/18. Always use `<Text variant>`; it caps font scaling at 200%.

## Layout
4pt grid (`xs 4, sm 8, md 12, lg 16, xl 24, xxl 32`). Radius: sm 8 controls, md 12 cards and inputs, lg 20 sheets, full for pills. Screen padding 16. Minimum touch target 48 dp. Motion 120/200/320 ms, only in response to user action; honour reduce-motion.

## Components
| Component | Notes |
|---|---|
| `Text` | Variants, theme colours, font scaling |
| `Button` | primary, secondary, ghost, danger; loading disables the button (no double submit); 48 dp |
| `Card` | Bordered surface; pressable variant |
| `StatusBadge` | Booking status pill with label |
| `TextField` | Visible label, error and hint, focus ring |
| `StateView` | loading, empty, error, offline in one component (GR-4) |

## Rules
- No hex values in screens or components; ESLint blocks them outside `src/theme`.
- All copy comes from `src/i18n/en.ts`.
- Write button labels as actions ("Send booking request"), errors as what happened plus how to fix it, empty states as the next action.
- Before building a screen, apply DS-04: tokens used, status labels present, no confirmation wording for PENDING, all four states designed.
