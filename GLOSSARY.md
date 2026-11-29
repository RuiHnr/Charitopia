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

**Project share**:
The percentage of a donation that reaches projects after the admin share is taken.
_Avoid_: program share, efficiency, funding percentage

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
The left column of the globe screen: a demo payment card (the gift about to be paid and the total given so far), the donor's gift, and the coins. There is no balance: the donor pays for the gift at send, with a demo payment that moves no real money.
_Avoid_: balance, account, credit, top-up

**Coin**:
A draggable amount (€5, €10, €20, €50, €100, or a custom coin) that the donor drops onto a project or organization. Coins are unlimited; they cost nothing until the donor pays. Every value is a coin, even the amounts that are banknotes in real euros.
_Avoid_: token, chip, note, banknote

**Custom coin**:
A coin the donor makes by typing an amount (whole euros, €1 to €500). It drags like the others, as often as wanted, until a new amount replaces it.
_Avoid_: free amount, own coin

**Coin stack**:
The pile of one coin value in the wallet. The donor drags the top coin off it and a new one refills from the bottom.
_Avoid_: pile, tray, denomination

**Allocation**:
The set of coins the donor has dropped but not yet paid for. The wallet shows it as "Your gift".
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
The animation of all donations travelling at once from the donor origin via headquarters to their targets.
_Avoid_: money flow animation, transfer

**Aura**:
The wave that spreads from a headquarters across the globe after an organization donation, lighting up that organization's projects.
_Avoid_: pulse, ripple, radiance

**Flow receipt**:
The breakdown shown in the wallet after a donation: where each euro went, with the admin share, the project share and the impact units. Past ones stay in the wallet's Receipts tab; each can be downloaded as a PDF.
_Avoid_: receipt, confirmation, summary card

## Globe

**Pin**:
A project's marker on the globe: a white disc with a ring and the category's icon, all grey. Once the donor has made a project donation to it, its ring and icon take the category colour and it grows with the euros given, slower and slower, up to a cap. That marks "I gave here", not "this project is done". An organization donation doesn't change any pin.
_Avoid_: marker, dot, point (for projects); landmark, built (a funded project isn't finished)

**Donor origin**:
Where the donor's money starts: the browser's location if the donor shares it, otherwise Munich. The flight starts here, the real globe opens over it, and it marks the globe with a gold beacon labelled "You" (or "Munich").
_Avoid_: home, start point, user location (in code)

**Recommendation filter**:
The toggle that limits the globe and the side panel to the categories the donor's archetype favours.
_Avoid_: personalization, matching, for-you filter

**Project card**:
The callout anchored to a pin that shows a project's photos, progress, admin share and the donor's contribution.
_Avoid_: detail panel, popup, tooltip

**Side panel**:
The floating panel on the right of the globe screen. It switches between the organization row and the project tiles, and its one filter and sort apply to the globe as well.
_Avoid_: sidebar, drawer, bar

**Organization row**:
The organization tiles in the side panel.
_Avoid_: tray, carousel, dock

**Organization tile**:
One organization in the organization row, showing its logo, name, main category and project share. Dropping a coin on it makes an organization donation.
_Avoid_: bubble, button, card

**Project tile**:
One project in the side panel, showing its organization's logo, title, category and project share. Selecting it flies to the pin and opens the project card; dropping a coin on it makes a project donation.
_Avoid_: project card (that is the callout on the pin), list item

## My Impact

**My Impact**:
The tab with the donor's dashboard: a KPI row, the impact-unit sentence and four charts.
_Avoid_: stats, analytics, profile
