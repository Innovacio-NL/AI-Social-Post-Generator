# Project memory

## Product intent & audience

- AI-gegenereerde LinkedIn-postgenerator (Vite + React + Tailwind). Gebruikers genereren posts vanuit vragen/prompts, slaan concepten op, bekijken eerdere posts en kopiëren de definitieve tekst naar LinkedIn.
- Postkwaliteit is belangrijk: opmaak moet overleven bij het plakken in LinkedIn (dat geen Markdown rendert).
- De app gebruikt Supabase (edge function voor de postgenerator) met een lokale Supabase-configuratie die voor publicatie geregistreerd moet zijn.
- Nu uitgebreid met een adminlaag: alleen admins mogen instellingen wijzigen en gebruikersbeheer uitvoeren (gebruikers aanmaken met e-mail + wachtwoord via beheerinterface).

## Brand personality & voice

- Nog geen expliciete brand voice; impliciete focus op gepolijste, productieklare output.

## Visual design & UX direction

- Gegenereerde post-varianten worden **altijd als afzonderlijke tabbladen** getoond (nooit onder elkaar), met navigatie via de tabbladen zelf én **Vorige/Volgende**-knoppen.
- Post-output wordt in een modal gerenderd met `white-space: pre-wrap` om regelafbrekingen exact te behouden.
- Admin-secties: aparte instellingenpagina (verborgen voor niet-admins in het menu, plus route-blokkering) en aparte gebruikersbeheerpagina met gebruikersoverzicht (e-mail, aanmaakdatum) en formulier om gebruikers aan te maken.
- JSX + Tailwind + lucide-react-iconen volgens template-conventies (zie `.bolt/prompt`).

## Decisions, constraints & rationale

- `formatForLinkedIn()` zet Markdown `**tekst**` om naar Unicode-bold; toegepast bij weergave én kopiëren, omdat LinkedIn Markdown stript.
- Opmaak alleen bij render/copy; opgeslagen concepten en eerdere posts behouden de `**`-markers in storage.
- Geverifieerd: geen regex/sanitizer verwijdert non-ASCII/emoji's uit AI-responses (alleen `<think>`-cleanup in de vraaggenerator); bewust afwezig gehouden.
- Robuuste splitsing van AI-output: nummerde antwoorden zonder scheidingsteken worden automatisch gesplitst, zodat elke variant een eigen tabblad krijgt.
- **Adminrol (nieuw)**: adminstatus wordt serverzijdig op accountniveau afgedwongen (niet door gebruikers zelf aanpasbaar, ook niet via aangepaste verzoeken). Instellingen worden centraal voor alle gebruikers geldend; gewone gebruikers gebruiken AI-instellingen alleen bij generatie.
- **Gebruikersbeheer (nieuw)**: admins maken gebruikers aan met e-mail + wachtwoord; wachtwoorden worden na aanmaak nooit opnieuw getoond en nooit in de browser verwerkt buiten de beheeractie om. Gewone gebruikers kunnen geen adminrollen toekennen.
- `support@innovacio.nl` is aangewezen als eerste adminaccount (wachtwoord: nooit in memory opslaan).
- Publicatie van de postgenerator edge function vereist registratie in de lokale Supabase-configuratie; build kan slagen terwijl publicatie daardoor blokkeert.

## Open questions & assumptions

- Moeten concepten/eerdere posts ooit retrospectief worden gemigreerd naar opgeslagen Unicode-tekst, of blijven markers in storage?
- Krijgen andere platforms (toekomstig) eigen formatters analoog aan `formatForLinkedIn()`?
- Krijgen bestaande gebruikers óók een rol/status in het beheeroverzicht, en is alleen "aanmaken" voldoende (geen bewerken/verwijderen) voor nu?
- Aanname: centrale AI-instellingen gelden voor alle gebruikers (bevestiging van de klant open).
- Aanname: Unicode-bold is acceptabel voor de doelgroep ondanks kleine toegankelijkheidsafwegingen.
- Aanname: de splitsingsfallback (op nummering) dekt praktische variaties in AI-output.