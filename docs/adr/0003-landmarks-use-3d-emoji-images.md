# Project pins and landmarks use 3D emoji images

DESIGN.md says icons are lucide outline only and bans fluffy 3D art outside the utopia intro. Project pins on the globe are the one exception, and everything else stays lucide and flat, including the intro buildings. Each pin shows its category's 3D emoji. Until the donor funds the project, the emoji is washed out inside a ring in the category colour. Once the donor has made a project donation, the pin turns into a landmark: the same emoji, full colour and bigger, so "your money built this" reads at a glance. The ring plus the emoji's shape also fixes a gap: before this, pins showed their category by colour alone, which DESIGN.md forbids. The images are Microsoft Fluent Emoji 3D (MIT): six 256 px PNGs bundled in `public/`, one per category (School, Deciduous tree, Dog, Hospital, Houses, Tent), and credited in the README.

## Considered options

- **Lucide outline icon on unfunded pins:** this would have needed no exception for unfunded pins, and they would have matched the intro buildings exactly. We rejected it so the globe has one visual language: the same emoji goes from washed out to full colour.
- **Real 3D models (GLB):** we rejected them. No free pack covers all six categories in one consistent emoji style, and loading, lighting and orienting models on the globe costs far more than the look is worth.
- **3dicons.co (CC0):** it has no school, hospital, animal or building icons.
- **Noto animated emoji:** the style is flat-glossy, not 3D, and the license is CC BY.

## Consequences

- One icon per category, not per project.
- Landmarks come only from project donations, so a single organization donation can't make several projects look "built".
- How much a project still needs stays in the project card, not on the pin.
- No build animation for now. One may be added later.
