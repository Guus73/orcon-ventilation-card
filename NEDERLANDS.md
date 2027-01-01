# Orcon Ventilation Card

Gebruik een bestaande integratie die de debieten en temperaturen in Home Assistant levert. De kaart leest sensoren en bedient de unit niet.

1. Open als beheerder **Instellingen → Marketplace → Toevoegen via link**. Koppel GitHub en plak de URL van deze openbare repository. Kies zo nodig Dashboard. Installeer en vernieuw de browser. Bij handmatig YAML-beheer voeg je de module toe die Marketplace toont.
2. Kies **Orcon Ventilation Card** in de kaartkiezer. Bij één herkende unit vult de kaart de sensoren zelf in. Bij meerdere units kies je de juiste groep onder Unit. Alleen een handmatige keuze wordt opgeslagen.
3. Open Sensoren voor handmatige koppelingen. Begin met de twee debieten, de vier temperaturen en de bypasspositie. Ontbrekende optionele labels worden verborgen. Een debiet van nul verbergt de bijbehorende stroom. Bij een open klep behouden beide stromen hun inlaatkleur.
4. Stel taal, snelheid, lettergrootte en achtergrondkleuren in. Gebruik voor een eigen afbeelding een vierkante foto in /config/www/orcon.png en vul /local/orcon.png in als URL. De Orcon-foto is ingebouwd. Laat image en dark_mode_image weg om deze te zien. De standaard snelheid is 1,5 en beide thema’s hebben een transparante achtergrond. Bestaande YAML-instellingen gaan voor.

De [voorbeelden](examples/) werken zonder apparaatnummer. De labelachtergrond is standaard `#00885555`. De kleurpunten liggen op 4, 8, 12, 16, 20, 21 en 23 °C. De [Engelse handleiding](README.md) beschrijft alle opties. Bij een upgrade van v5 wijzig je het kaarttype naar custom:orcon-ventilation-card. Bewaar je oude kaart en foto tot je de nieuwe versie hebt getest.

## Herstel na v6.0 of v6.1.0

In de Nederlandse editor konden veldnamen verschoven zijn. Open Sensoren en klik bij herkenbare fouten op **Herstel oude Nederlandse sensorkoppelingen**. Controleer alle velden voordat je opslaat, vooral als je ook handmatig YAML hebt aangepast. Ontbreekt de knop, corrigeer de koppelingen handmatig. Bij één unit kun je ook de verkeerde koppelingen weghalen voor automatische detectie. De kaart herkent nu ook sensor.32_123456_indoor_temp en soortgelijke namen zonder fan_.
