# bitdle

Codzienna zgadywanka z polskiego rapu. Słyszysz **0,1 sekundy** numeru. Wiesz już, co to?

### [▶ Zagraj teraz](https://wisniowastudio.github.io/Bitdle/)

Za darmo, bez konta i bez instalowania, na telefonie i na komputerze.

<p align="center">
  <img src="docs/screeny/1-audio.png" alt="Tryb Audio: 0,5 sekundy numeru" width="24%">
  <img src="docs/screeny/2-trafienie.png" alt="Trafienie w pierwszej próbie: napis Legenda" width="24%">
  <img src="docs/screeny/3-okladka.png" alt="Tryb Okładka: obraz w pikselach" width="24%">
  <img src="docs/screeny/4-podpowiedzi.png" alt="Podpowiedzi: wykonawca i album" width="24%">
  <img src="docs/screeny/5-wykonawcy.png" alt="Wybór wykonawców" width="24%">
  <img src="docs/screeny/6-bez-konca.png" alt="Tryb Bez końca z serią 12" width="24%">
  <img src="docs/screeny/7-wyszukiwarka.png" alt="Wyszukiwarka utworów" width="24%">
  <img src="docs/screeny/8-passa.png" alt="Wynik dnia i passa 14 dni" width="24%">
</p>

## Tryby

| | Na czym polega | Próby |
|---|---|---|
| **Audio** | Słuchasz fragmentu od pierwszego bitu: 0,1 → 0,5 → 1 → 2 → 5 → 15 s. Przed 5. strzałem poznajesz wykonawcę, a przed 6. także album. | 6 |
| **Okładka** | Zgadujesz album albo singiel po rozpikselowanej okładce, która wyostrza się z każdym pudłem. | 6 |
| **Który nie pasuje** | Cztery tytuły na czas: trzy są jednego wykonawcy, a Ty wskazujesz czwarty. Masz 10 s na łatwym, 7 s na średnim i 5 s na trudnym. | 1 |
| **Tekst** | Fragment tekstu odsłania się słowo po słowie. | *już wkrótce* |
| **Dokończ wers** | Dopisujesz brakujące słowa. | *już wkrótce* |

**Codzienna:** trzy zagadki dziennie (łatwa, średnia i trudna), takie same dla wszystkich. Nowe są o północy. Traf cokolwiek każdego dnia, a Twoja passa będzie rosła.

**Bez końca:** gra na jednym życiu, aż do pierwszego pudła. Sam wybierasz wykonawców, a nawet pojedyncze albumy, single i featy.

Im popularniejszy numer, tym łatwiejszy poziom. Ranking jest wspólny dla wszystkich, więc najbardziej znani mają najwięcej łatwych utworów.

## Wykonawcy

Otsochodzi · OKI · Mata · Bedoes 2115 · Malik Montana · Sobel · White 2115 · Pezet · Żabson · Young Igi · wane · Sentino · bambi · 2115 · PRO8L3M · Hubert.

To ponad 2100 utworów i 900 okładek, a lista rośnie. Brakuje kogoś? [Napisz w Issues](https://github.com/WisniowaStudio/Bitdle/issues).

---

## Dla programistów

Strona jest statyczna: Next.js (App Router), TypeScript i CSS Modules, bez serwera i bez bazy danych. Wyniki gracza zostają w jego przeglądarce. Fragmenty audio i obrazy ładują się prosto z Deezera.

### Uruchomienie

Potrzebny jest Node.js 22 (co najmniej 22.18).

```bash
git clone https://github.com/WisniowaStudio/Bitdle.git
cd Bitdle
npm install
npm run dev
```

Gra działa pod adresem http://localhost:3000.

### Jak dodać wykonawcę

1. Dopisz go w [`config/artists.json`](config/artists.json) i wrzuć zmianę na `main`.
2. GitHub Actions sam pobierze utwory i okładki, a potem przebuduje stronę. Trwa to około 15 minut.

Na Deezerze bywa kilku wykonawców o tej samej nazwie. Podaj wtedy `ids` z adresu właściwego profilu, a jeśli kilka osób dzieli jeden profil, także listę płyt w `albums`. Wszystkie pola są opisane na początku pliku.

Dzisiejsza zagadka się przy tym nie zmienia. Nowe utwory wchodzą do gry codziennej od jutra.

### Automaty

| Workflow | Co robi |
|---|---|
| **GitHub Pages** | buduje i publikuje stronę po każdej zmianie na `main` |
| **Baza utworów** | odświeża `data/tracks.json` i kalendarz zagadek Audio |
| **Okładki** | odświeża `data/covers.json` i kalendarz zagadek z okładkami |

Każdy można też uruchomić ręcznie: **Actions → nazwa → Run workflow**.

We własnym forku włącz najpierw **Settings → Pages → Source: GitHub Actions**.

### Struktura

```
app/          strony
components/   interfejs gry
lib/          logika: dzień, losowanie, wykrywanie bitu, zapis wyników
config/       lista wykonawców
data/         utwory, okładki i kalendarz zagadek (generowane)
scripts/      pobieranie danych z Deezera
spec.md       pełny opis gry i zasad
```

<details>
<summary>Tryby z tekstami</summary>

Tekst i Dokończ wers włączą się, gdy w `data/teksty.json` pojawią się wpisy. Plik można złożyć w [formularzu](https://wisniowastudio.github.io/Bitdle/dodaj/) z krótkich fragmentów wpisanych ręcznie.

Drugi sposób to klucz API [Musixmatch](https://developer.musixmatch.com) zapisany jako sekret repozytorium `MUSIXMATCH_KEY`. Strona jest statyczna, więc taki klucz da się podejrzeć w jej kodzie.

</details>

## Prawa

bitdle to projekt fanowski, niezwiązany z Deezerem, artystami ani wytwórniami. Prawa do nagrań, okładek i tekstów należą do ich właścicieli.
