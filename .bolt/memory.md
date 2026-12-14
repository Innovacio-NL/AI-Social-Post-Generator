# Project memory

## Product intent & audience

- AI-gegenereerde LinkedIn-postgenerator (Vite + React + Tailwind). Gebruikers genereren posts vanuit vragen/prompts, slaan concepten op, bekijken eerdere posts en kopiëren de definitieve tekst naar LinkedIn.
- Postkwaliteit is belangrijk: opmaak moet overleven bij het plakken in LinkedIn (dat geen Markdown rendert).
- Supabase-backend met edge function voor de postgenerator; lokale Supabase-configuratie moet voor publicatie geregistreerd zijn.
- Adminlaag: alleen admins wijzigen instellingen en beheren gebruikers (aanmaken + rollen toekennen/intrekken).

## Brand personality & voice

- Nog geen expliciete brand voice; impliciete focus op gepolijste, productieklare output.

## Visual design & UX direction

- Gegenereerde post-varianten worden **altijd als afzonderlijke tabbladen** getoond (nooit onder elkaar), met navigatie via tabbladen én **Vorige/Volgende**-knoppen.
- Post-output in een modal met `white-space: pre-wrap` om regelafbrekingen exact te behouden.
- Aparte instellingenpagina (verborgen voor niet-admins in menu + route-blokkering) en aparte gebruikersbeheerpagina.
- Gebruikersoverzicht toont per gebruiker: e-mail, aanmaakdatum, rol én laatste inlog (datum + tijdstip, bijv. "14 dec 2026 14:32"); bij nooit ingelogd staat er "Nooit ingelogd".
- Duidelijke meldingen bij succes/fouten in beheeracties (bijv. e-mailadres bestaat al).
- JSX + Tailwind + lucide-react-iconen volgens template-conventies (zie `.bolt/prompt`).

## Decisions, constraints & rationale

- `formatForLinkedIn()` zet Markdown `**tekst**` om naar Unicode-bold; toegepast bij weergave én kopiëren, omdat LinkedIn Markdown stript.
- Opmaak alleen bij render/copy; opgeslagen concepten en eerdere posts behouden de `**`-markers in storage.
- Geverifieerd: geen regex/sanitizer verwijdert non-ASCII/emoji's uit AI-responses (alleen `<think>`-cleanup); bewust afwezig gehouden.
- Robuuste splitsing van AI-output: nummerde antwoorden zonder scheidingsteken worden automatisch gesplitst per tabblad.
- **Centrale instellingen (bevestigd door klant)**: instellingen gelden voor álle gebruikers; alleen admins kunnen ze bekijken/wijzigen; gewone gebruikers kunnen ze niet aanpassen, AI-functies lezen ze serverzijdig uit.
- **Adminrol (bevestigd/uitgebreid)**: adminstatus serverzijdig op accountniveau afgedwongen. Admins kunnen gewone gebruikers admin maken én rechten intrekken, behalve bij het laatste overgebleven adminaccount. Admins kunnen hun eigen rechten niet per ongeluk verwijderen.
- Gebruikersaanmaak, rolwijzigingen en ophalen van laatste-inloggegevens uitsluitend via beveiligde beheeractie (serverfunctie, alleen voor admins); gevoelige Supabase-beheersleutel blijft buiten de browser; wachtwoorden worden nooit opnieuw getoond of in memory opgeslagen.
- `support@innovacio.nl` is eerste admin met bestaand wachtwoord (niet gewijzigd).
- Databasebeveiliging voor instellingen beperkt tot adminaccounts.
- Publicatie van de edge function vereist registratie in de lokale Supabase-configuratie; build kan slagen terwijl publicatie daardoor blokkeert.

## Open questions & assumptions

- Moeten concepten/eerdere posts ooit retrospectief worden gemigreerd naar Unicode-tekst in storage, of blijven `**`-markers staan?
- Krijgen andere platforms (toekomstig) eigen formatters analoog aan `formatForLinkedIn()`?
- Is naast aanmaken + rol toekennen/intrekken ook bewerken/verwijderen van gebruikers gewenst?
- Aanname: Unicode-bold is acceptabel ondanks kleine toegankelijkheidsafwegingen.
- Aanname: de splitsingsfallback (op nummering) dekt praktische variaties in AI-output.