# POT interface redesign

## Visual direction
- Material 3 Expressive-inspired app UI: clear hierarchy, rounded surfaces, pill-shaped actions, stronger touch targets, and adaptive navigation.
- Pedant-inspired brand palette: deep navy, white, and warm yellow accent. The selected hex values are UI approximations, not an official brand-token export.
- Removed the previous lime/green palette, decorative orbit artwork, and oversized marketing-style hero treatment.

## Navigation by screen size
- Desktop: persistent expanded sidebar with grouped destinations.
- Tablet: compact-width persistent sidebar; content layouts collapse to one column when needed.
- Phone: bottom navigation for Overview, Calculator, Buyback, and Price; secondary destinations live under More.

## App identity
- Updated POT app mark, SVG icon, raster PWA icons, manifest theme/background colors, and Service Worker cache version.
- No new runtime packages were added.
