# Charitopia

Charitopia shows donors on a 3D globe where their money goes: from them, through a charity's headquarters, to real projects. These are the terms the code, issues and UI use.

## Charities and data

**Organization**:
A real charity in the database, with its cost breakdown, headquarters and projects.
_Avoid_: charity, NGO, org (in code and UI text)

**Project**:
A concrete, located piece of work an organization runs, such as building classrooms in Chikwawa.
_Avoid_: campaign, cause, initiative

**Headquarters**:
The organization's main office location, where every donation stops first and the admin share is taken.
_Avoid_: HQ (in UI text), office, base

**Category**:
One of six areas a project belongs to: Education, Environment & Climate, Animals, Health, Community & Hunger, Emergency aid.
_Avoid_: sector, theme, cause area

**Admin share**:
The percentage of a donation the organization keeps for administration and fundraising, taken from its published figures.
_Avoid_: overhead, fee, cut

**Impact unit**:
What a fixed amount buys in a project, as stated by the organization, such as "€25 = 1 school desk".
_Avoid_: impact metric, KPI

**Source**:
The URL a stored fact was taken from. Every fact about an organization or project has one.
_Avoid_: reference, citation

**Ingestion**:
The offline script run that turns an organization's website or annual report into reviewed database records using Claude.
_Avoid_: scraping, import, sync

## Intro and profile

**Utopia**:
The blurred, featureless globe in the intro, where the user places helping hands on buildings before any real data appears.
_Avoid_: game, onboarding world

**Building**:
One of the six utopia places (school, forest, animal shelter, hospital, community center, aid station). Each stands for one category.
_Avoid_: area, zone, slot

**Helping hand**:
The token the user drops onto a building in the intro. There are five, and they are never money.
_Avoid_: coin, point, vote

**Archetype**:
The donor profile derived from where the user placed the most helping hands, such as Bookworm or World Hugger.
_Avoid_: personality type, MBTI, persona

**Twist**:
The moment the utopia turns into the real globe and its buildings become real project pins.
_Avoid_: reveal, transition (when meaning this specific moment)

**Donor**:
The anonymous person using the app, identified only by a cookie ID.
_Avoid_: user (in UI text), customer, account

## Donating

**Wallet**:
The donor's demo balance, which starts at €50 and is never real money.
_Avoid_: balance, account, credit

**Coin**:
A draggable amount from the wallet (€5, €10 or €20) that the donor drops onto a project or organization.
_Avoid_: token, chip

**Allocation**:
The set of coins the donor has dropped but not yet sent.
_Avoid_: cart, basket, pending donations

**Donation**:
One sent amount to one target: a single project, or a whole organization.
_Avoid_: payment, transaction, gift

**Project donation**:
A donation earmarked for one project. It flies to the headquarters and on to the project.
_Avoid_: targeted donation

**Organization donation**:
A donation to the whole organization. It stops at the headquarters, which then sends out an aura across its projects.
_Avoid_: general donation, unrestricted gift

**Review**:
The summary step that lists every target in the allocation, with the admin share and the total, before sending.
_Avoid_: checkout, cart

**Flight**:
The animation of all donations travelling at once from Munich via headquarters to their targets.
_Avoid_: money flow animation, transfer

**Aura**:
The wave that spreads from a headquarters across the globe after an organization donation, lighting up that organization's projects.
_Avoid_: pulse, ripple, radiance

**Flow receipt**:
The card shown after a donation that breaks down where each euro went: the admin share, the project share and the impact units.
_Avoid_: receipt, confirmation, summary card

## Globe

**Pin**:
A project's marker on the globe. Until the donor funds the project it is a ring in the category colour holding a washed-out icon of the category; then it becomes a landmark.
_Avoid_: marker, dot, point (for projects)

**Landmark**:
The 3D icon of the project's category that stands in place of the pin once the donor has made a project donation to it. An organization donation never creates one.
_Avoid_: building (that is the intro), filled pin, trophy, badge

**Recommendation filter**:
The toggle that limits the globe and the organization row to the categories the donor's archetype favours.
_Avoid_: personalization, matching, for-you filter

**Project card**:
The callout anchored to a pin that shows a project's photos, progress, admin share and the donor's contribution.
_Avoid_: detail panel, popup, tooltip

**Organization row**:
The floating row of organization tiles at the bottom of the globe screen.
_Avoid_: tray, carousel, dock

**Organization tile**:
One organization in the organization row, showing its logo, name and admin share. Dropping a coin on it makes an organization donation.
_Avoid_: bubble, button, card

## My Impact

**My Impact**:
The tab with the donor's dashboard: a KPI row, the impact-unit sentence and four charts.
_Avoid_: stats, analytics, profile
