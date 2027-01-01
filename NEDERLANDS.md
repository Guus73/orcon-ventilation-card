# Orcon Ventilation Card

Gebruik een bestaande integratie die de debieten en temperaturen in Home Assistant levert. De kaart leest sensoren en bedient de unit niet.

1. Open als beheerder **Instellingen → Marketplace → Toevoegen via link**. Koppel GitHub en plak de URL van deze openbare repository. Kies zo nodig Dashboard. Installeer en vernieuw de browser. Bij handmatig YAML-beheer voeg je de module toe die Marketplace toont.
2. Kies **Orcon Ventilation Card** in de kaartkiezer. Bij één herkende unit vult de kaart de sensoren zelf in. Bij meerdere units kies je de juiste groep onder Unit. Alleen een handmatige keuze wordt opgeslagen.
3. Open Sensoren voor handmatige koppelingen. Begin met de twee debieten, de vier temperaturen en de bypasspositie. Ontbrekende optionele labels worden verborgen. Een debiet van nul verbergt de bijbehorende stroom. Bij een open klep behouden beide stromen hun inlaatkleur.
4. Stel taal, snelheid, lettergrootte en achtergrondkleuren in. Gebruik voor een eigen afbeelding een vierkante foto in /config/www/orcon.png en vul /local/orcon.png in als URL. De Orcon-foto is ingebouwd. Laat image en dark_mode_image weg om deze te zien. De standaard snelheid is 1,5 en beide thema’s hebben een transparante achtergrond. Bestaande YAML-instellingen gaan voor.

De [voorbeelden](examples/) werken zonder apparaatnummer. De labelachtergrond is standaard `#00885555`. De kleurpunten liggen op 4, 8, 12, 16, 20, 21 en 23 °C. De [Engelse handleiding](README.md) beschrijft alle opties. Bij een upgrade van v5 wijzig je het kaarttype naar custom:orcon-ventilation-card. Bewaar je oude kaart en foto tot je de nieuwe versie hebt getest.

## Herstel na v6.0 of v6.1.0

In de Nederlandse editor konden veldnamen verschoven zijn. Open Sensoren en klik bij herkenbare fouten op **Herstel oude Nederlandse sensorkoppelingen**. Controleer alle velden voordat je opslaat, vooral als je ook handmatig YAML hebt aangepast. Ontbreekt de knop, corrigeer de koppelingen handmatig. Bij één unit kun je ook de verkeerde koppelingen weghalen voor automatische detectie. De kaart herkent nu ook sensor.32_123456_indoor_temp en soortgelijke namen zonder fan_.

## Labels en posities

Selecteer een meetwaarde of kop in **Labels en posities**. X en Y zijn percentages van de kaartbreedte en -hoogte, vanaf links en boven gemeten tot het midden van het label. Controleer het voorbeeld op overlap en afsnijding bij de rand. Met **Herstel dit label** wis je de aanpassingen voor één label. Verbergen laat de onderliggende sensor en animatie actief.

## Meetwaarden

- Kies bij Debiet tussen de oorspronkelijke eenheid, L/s en m³/h. Decimalen geldt voor numerieke meetwaarden met eenheid. Auto behoudt de oorspronkelijke weergave en gebruikt één decimaal voor berekende waarden.
- Zonder gekoppelde rendementssensor berekent de kaart het temperatuurrendement als 100 × (toevoer − buiten) / (binnen − buiten). Dit is een schatting en geen meting van het energieverbruik. De kaart toont geen berekening bij een open of onbekende bypass, minder dan 2 °C verschil, ontbrekende temperaturen, een niet-positief of onleesbaar gekoppeld debiet of een uitkomst buiten 0–100%. Zonder klepsensor gaat de kaart uit van een gesloten bypass.
- De filterbalk vereist een sensor met het resterende percentage. Tot en met 5% is de balk rood, tot en met 20% oranje, onder 50% geel en vanaf 50% groen.
- Controleer bij een waarschuwing onder Sensoren of de eenheid past. Bij onbekende namen en gelijke eenheden kan een verwisseling onopgemerkt blijven.

## Updatemelding

De [voorbeeldautomatisering](examples/update-notification.yaml) geeft een melding in Home Assistant. Zoek de update-entiteit op onder Instellingen → Apparaten en diensten → Marketplace en vervang beide voorbeeld-ID’s. Plak het voorbeeld in de YAML-editor van een nieuwe automatisering. Voor een telefoonmelding kies je in de automatiseringseditor de meldingsactie van je telefoon. [Documentatie](https://www.home-assistant.io/integrations/marketplace/#keeping-installations-up-to-date).

## RAMSES en filterweergave (6.4)

De kaart vraagt Home Assistant lokaal om de registergegevens van RAMSES-sensoren. Als de integratie een unieke sleutel met apparaatadres en meetfunctie levert, kan de kaart ook hernoemde entiteiten herkennen. Anders gebruikt hij bekende namen en eenheden. Controleer onder Sensoren de gekozen entiteit en eenheid. Bij meerdere units kies je de juiste unit. Corrigeer onduidelijke of ontbrekende koppelingen handmatig. Een eigen keuze blijft behouden. Wis het veld om opnieuw automatisch te zoeken.

RAMSES kan zowel dagen als procenten doorgeven. De kaart kiest bij voorkeur het percentage. Wil je beide tonen, koppel de dagen aan Filter en het percentage aan Filter (%). De tweede koppeling kan ook automatisch worden gevonden bij hetzelfde apparaat. Zonder percentage is er geen balk. Er wordt geen levensduur uit dagen geschat.

Onder Filterbalk stel je breedte (percentage van de kaart), hoogte (px, begrensd op 2% van de kaartbreedte) en kleuren in. Onder Labels en posities → Filter verplaats je het geheel. De schakelaar staat onder Meetwaarden. Handmatig gekoppelde externe sensoren blijven mogelijk. Waarschuwingen signaleren herkenbare afwijkingen en kunnen niet iedere verwisseling uitsluiten.
