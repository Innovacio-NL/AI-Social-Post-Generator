# Project memory

## Product intent & audience

- AI-gegenereerde LinkedIn-postgenerator (Vite + React + Tailwind). Gebruikers genereren posts vanuit vragen/prompts, slaan concepten op, bekijken eerdere posts en kopiëren de definitieve tekst naar LinkedIn.
- Postkwaliteit is belangrijk: opmaak moet overleven bij het plakken in LinkedIn (dat geen Markdown rendert).
- De app gebruikt Supabase (edge function voor de postgenerator) met een lokale Supabase-configuratie die voor publicatie geregistreerd moet zijn.

## Brand personality & voice

- Nog geen expliciete brand voice; impliciete focus op gepolijste, productieklare output.

## Visual design & UX direction

- Gegenereerde post-varianten worden **altijd als afzonderlijke tabbladen** getoond (nooit onder elkaar), met navigatie via de tabbladen zelf én **Vorige/Volgende**-knoppen.
- Post-output wordt in een modal gerenderd met `white-space: pre-wrap` om regelafbrekingen exact te behouden.
- JSX + Tailwind + lucide-react-iconen volgens template-conventies (zie `.bolt/prompt`).

## Decisions, constraints & rationale

- `formatForLinkedIn()` zet Markdown `**tekst**` om naar Unicode-bold; toegepast bij weergave én kopiëren, omdat LinkedIn Markdown stript.
- Opmaak alleen bij render/copy; opgeslagen concepten en eerdere posts behouden de `**`-markers in storage.
- Geverifieerd: geen regex/sanitizer verwijdert non-ASCII/emoji's uit AI-responses (alleen `<think>`-cleanup in de vraaggenerator); bewust afwezig gehouden.
- Geverifieerd: LinkedIn platformGuide verbiedt emoji's niet.
- **Robuuste splitsing van AI-output (nieuw)**: de AI levert soms meerdere posts zonder het verwachte scheidingsteken; de parsing is robuust gemaakt zodat varianten altijd apart worden. Genummerde antwoorden zonder scheidingsteken worden automatisch gesplitst. Rationale: garandeert dat elke variant een eigen tabblad krijgt met correcte Vorige/Volgende-navigatie.
- Publicatie van de postgenerator edge function vereist registratie in de lokale Supabase-configuratie; build kan slagen terwijl publicatie daardoor blokkeert.

## Open questions & assumptions

- Moeten concepten/eerdere posts ooit retrospectief worden gemigreerd naar opgeslagen Unicode-tekst, of blijven markers in storage?
- Krijgen andere platforms (toekomstig) eigen formatters analoog aan `formatForLinkedIn()`?
- Aanname: Unicode-bold is acceptabel voor de doelgroep ondanks kleine toegankelijkheids-/screenreader-afwegingen.
- Aanname: de splitsingsfallback (op nummering) dekt de praktische variaties in AI-output; nieuwe uitzonderlijke outputformaten kunnen aanpassing vereisen.