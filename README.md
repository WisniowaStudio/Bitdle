# bitdle

Zgadnij polski rap po pierwszych sekundach, po tekście albo dokończ wers.

**Zagraj:** https://wisniowastudio.github.io/Bitdle/

---

## O co chodzi

- **Audio**: słyszysz 0,1 s utworu. Każde pudło albo pominięcie wydłuża fragment: 0,5 → 1 → 2 → 5 → 15 s. Masz 6 prób.
- **Tekst**: fragment tekstu odsłania się po jednym słowie, maksymalnie 15.
- **Dokończ wers**: dopisz brakujące słowa. Po każdym pudle w luce pojawia się podpowiedź: liczba słów, liczba liter, pierwsze litery. Masz 4 próby.

Dwa tryby:

- **Codzienna**: trzy utwory dnia (łatwy, średni, trudny), te same dla wszystkich.
- **Bez końca**: utwór za utworem na jednym życiu. Możesz wybrać wykonawców, albumy, single i featy.

Trudność zależy od popularności utworu. Łatwy to największe hity.

## Uruchomienie u siebie

```bash
npm install
npm run dev
```

Strona startuje na http://localhost:3000.

## Hosting na GitHub Pages

Każdy push na `main` buduje statyczną wersję strony i wrzuca ją na GitHub Pages (`.github/workflows/pages.yml`).

Przy pierwszym razie trzeba włączyć Pages w repozytorium: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Potem wystarczy pushować.

GitHub Pages nie ma serwera, więc utwór dnia liczy się w przeglądarce, ze strefy czasowej Europe/Warsaw. Fragmenty audio, okładki i zdjęcia gra bierze w przeglądarce prosto z Deezera (30-sekundowe podglądy).

## Baza utworów

`data/tracks.json` to prawdziwa dyskografia wykonawców z `config/artists.json` (albumy, EP-ki, single i featy z topki), pobrana z Deezera. Trudność zależy od popularności utworu na Deezerze. Bazę buduje skrypt `scripts/build-db.mjs`.

Żeby odświeżyć bazę albo dodać wykonawcę:

1. Dopisz wykonawcę w `config/artists.json` (albo nic nie zmieniaj, jeśli chcesz tylko odświeżyć).
2. Wejdź w **Actions → Baza utworów → Run workflow**. Zmiana `config/artists.json` uruchamia to samo automatycznie.
3. Workflow sam zapisze nową bazę i przebuduje stronę.

Nowa baza zmienia utwory dnia, więc najlepiej odświeżać ją wieczorem.

## Struktura

- `app/`: strony (Next.js, App Router)
- `components/`: interfejs gry
- `lib/`: logika (dzień, losowanie, zapis wyników)
- `data/tracks.json`: baza utworów (generowana), `data/teksty.json`: fragmenty tekstów i wersy
- `scripts/build-db.mjs`: budowanie bazy z Deezera
- `config/artists.json`: lista wykonawców
- `spec.md`: pełna specyfikacja gry

## Zasady projektu

- Zero utworów, w których Taco Hemingway jest głównym wykonawcą. Featy zostają.
- Teksty w grze to krótkie fragmenty. Prawa do tekstów i nagrań należą do artystów i wytwórni.
- Tryby Tekst i Dokończ wers ruszą po dodaniu tekstów do `data/teksty.json`. Teksty muszą pochodzić ze źródła z licencją (np. API dostawcy tekstów), dlatego na razie lista jest pusta.
