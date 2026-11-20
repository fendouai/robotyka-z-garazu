# Robotyka z garażu

Lokalna strona dla osób w Polsce, które chcą zacząć z robotyką bez dostępu do laboratorium:
tani, sprawdzony sprzęt (ramiona, czworonogi, humanoidy, roboty mobilne, RPi/Jetson, kamery RGB i głębi, LiDAR-y, napędy),
dopasowanie zestawu do celu i budżetu, otwarte projekty na inspirację oraz zasoby do badań zdalnych (symulatory, datasety, darmowe GPU, PLGrid).

## Uruchomienie

Czysty HTML/CSS/JS, bez builda. Otwórz `index.html` w przeglądarce albo:

```bash
python3 -m http.server 8790
```

i wejdź na http://localhost:8790.

## Pliki

- `data.js` — cały katalog: sprzęt (`HUB.items`), cele i progi budżetowe (`HUB.goals`), projekty, zasoby, porady zakupowe. Tu dopisujesz nowe pozycje.
- `app.js` — dopasowanie do celu, filtry katalogu, „Mój zestaw” (zapisywany w `localStorage` przeglądarki).
- `styles.css` — wygląd, jasny i ciemny motyw.

## Uwagi

- Ceny to orientacyjne kwoty brutto w PLN z połowy 2026 r. — sprawdzaj aktualne.
- Linki do sklepów (Botland, Kamami, Allegro, TME, AliExpress) to linki do wyszukiwarek po frazie `q`, żeby nie psuły się przy zmianie oferty.
- Linki do producentów sprawdzone 2026-11-20 (Bambu Lab i Annin blokują boty, ale działają w przeglądarce).
